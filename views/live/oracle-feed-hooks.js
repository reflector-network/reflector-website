import {useEffect, useState} from 'react'
import {isValidContract} from '@stellar-expert/ui-framework'
import {
    fetchContractInfo,
    fetchContractUpdates,
    fetchOracleConfig,
    getAssetMeta,
    getBaseAssetCode,
    loadAssetMeta
} from '../contract/oracle-contract-data'

const configCache = new Map()

/**
 * Load orchestrator config, sharing a single request per network between all widgets on the page
 * @param {string} network
 * @return {Promise<{contracts: Object.<string, {}>}>}
 */
export function loadOracleConfig(network) {
    let res = configCache.get(network)
    if (!res) {
        res = fetchOracleConfig(network)
            .catch(e => {
                configCache.delete(network)
                throw e
            })
        configCache.set(network, res)
    }
    return res
}

/**
 * @param {string} network
 * @return {{contracts: Object.<string, {}>}|undefined}
 */
export function useOracleConfig(network) {
    const [config, setConfig] = useState()
    useEffect(() => {
        let active = true
        setConfig(undefined)
        loadOracleConfig(network)
            .then(res => active && setConfig({...res, network}))
            .catch(e => console.error(e))
        return () => {
            active = false
        }
    }, [network])
    return config?.network === network ? config : undefined
}

const oracleTypes = ['oracle', 'oracle_beam']
const sourceOrder = ['exchanges', 'pubnet', 'forex', 'testnet']

/**
 * Price oracles (Pulse first, then Beam) from the orchestrator config
 * @param {{contracts: Object.<string, {}>}} config
 * @param {'oracle'|'oracle_beam'} [type] - Return only oracles of the given type
 * @return {{}[]}
 */
export function listPriceOracles(config, type) {
    if (!config)
        return []
    return Object.values(config.contracts)
        .filter(c => (type ? c.type === type : oracleTypes.includes(c.type)) && !!c.baseAsset)
        .sort((a, b) => oracleTypes.indexOf(a.type) - oracleTypes.indexOf(b.type) ||
            rank(a.dataSource) - rank(b.dataSource))
}

function rank(dataSource) {
    const pos = sourceOrder.indexOf(dataSource || 'exchanges')
    return pos < 0 ? sourceOrder.length : pos
}

/**
 * Timestamps in oracle update events may be expressed in seconds or milliseconds
 * @param {number} ts
 * @return {number} - Timestamp in milliseconds
 */
export function normalizeTimestamp(ts) {
    return ts < 1e12 ? ts * 1000 : ts
}

/**
 * Update period of the oracle, in milliseconds
 * @param {{timeframe: number}} contract
 * @return {number}
 */
export function getTimeframe(contract) {
    return contract?.timeframe || 300000
}

/**
 * Fetch recent price updates and merge them into the latest known price for each asset
 * @param {{}} contract
 * @param {string} network
 * @param {number} depth - How many recent updates to merge
 * @return {Promise<{timestamp: number, prices: {asset: string, price: string, type: string}[]}>}
 */
async function fetchLatestPrices(contract, network, depth) {
    const updates = await fetchUpdatesWithAssetMeta(contract, network, depth)
    const prices = new Map()
    let timestamp = 0
    for (const {updates: update} of updates) { //from the most recent to the oldest
        const ts = normalizeTimestamp(update.timestamp)
        if (ts > timestamp) {
            timestamp = ts
        }
        for (const a of update.assets) {
            if (!a.asset || !(parseFloat(a.price) > 0) || prices.has(a.asset))
                continue
            prices.set(a.asset, a)
        }
    }
    return {timestamp, prices: sortByAssetOrder(contract, [...prices.values()])}
}

/**
 * Fetch recent updates together with assets metadata, so getAssetCode() and getAssetDomain() can display it right away
 * @param {{}} contract
 * @param {string} network
 * @param {number} limit
 * @return {Promise<{}[]>}
 */
async function fetchUpdatesWithAssetMeta(contract, network, limit) {
    const [updates] = await Promise.all([
        fetchContractUpdates(contract.contractId, network, {limit}, contract.assets, contract.baseAsset),
        loadAssetMeta(network, contract.assets)
    ])
    return updates
}

function sortByAssetOrder(contract, prices) {
    const order = (contract.assets || []).map(a => a.code)
    const pos = asset => {
        const i = order.indexOf(asset)
        return i < 0 ? order.length : i
    }
    return prices.sort((a, b) => pos(a.asset) - pos(b.asset))
}

/**
 * Latest prices of the oracle, refreshed after each update period
 * @param {{}} contract
 * @param {string} network
 * @return {{timestamp: number, prices: {asset: string, price: string, type: string}[]}|null}
 */
export function useLatestPrices(contract, network) {
    const [data, setData] = useState(null)
    const contractId = contract?.contractId
    useEffect(() => {
        setData(null)
        if (!contract)
            return
        let active = true
        let timer
        //Beam oracles publish only changed prices, so merge a longer tail of updates for them
        const depth = contract.type === 'oracle_beam' ? 20 : 3
        const timeframe = getTimeframe(contract)
        const load = () => {
            fetchLatestPrices(contract, network, depth)
                .then(res => {
                    if (!active)
                        return
                    setData(prev => prev?.timestamp === res.timestamp ? prev : {...res, key: contractId + network})
                })
                .catch(e => {
                    console.error(e)
                    active && setData(prev => prev || {timestamp: 0, prices: [], error: true, key: contractId + network})
                })
                .finally(schedule)
        }
        const schedule = () => {
            if (!active)
                return
            //poll shortly after the next expected update, skip polling while the page is hidden
            const delay = timeframe - Date.now() % timeframe + 20000
            timer = setTimeout(() => {
                if (document.visibilityState === 'hidden')
                    return schedule()
                load()
            }, delay)
        }
        load()
        return () => {
            active = false
            clearTimeout(timer)
        }
    }, [contractId, network])
    return data?.key === contractId + network ? data : null
}

/**
 * Recent price updates history
 * @param {{}} contract
 * @param {string} network
 * @param {number} limit
 * @return {{timestamp: number, prices: Object.<string, string>}[]|null}
 */
export function useFeedHistory(contract, network, limit = 20) {
    const [history, setHistory] = useState(null)
    const contractId = contract?.contractId
    useEffect(() => {
        setHistory(null)
        if (!contract)
            return
        let active = true
        let timer
        const timeframe = getTimeframe(contract)
        const load = () => {
            fetchUpdatesWithAssetMeta(contract, network, limit)
                .then(updates => {
                    if (!active)
                        return
                    const res = updates.map(({updates: u}) => {
                        const prices = {}
                        for (const a of u.assets) {
                            if (a.asset && parseFloat(a.price) > 0) {
                                prices[a.asset] = a.price
                            }
                        }
                        return {timestamp: normalizeTimestamp(u.timestamp), prices}
                    })
                    setHistory(prev => prev && prev[0]?.timestamp === res[0]?.timestamp ? prev : res)
                })
                .catch(e => {
                    console.error(e)
                    active && setHistory(prev => prev || [])
                })
                .finally(schedule)
        }
        const schedule = () => {
            if (!active)
                return
            const delay = timeframe - Date.now() % timeframe + 20000
            timer = setTimeout(() => {
                if (document.visibilityState === 'hidden')
                    return schedule()
                load()
            }, delay)
        }
        load()
        return () => {
            active = false
            clearTimeout(timer)
        }
    }, [contractId, network, limit])
    return history
}

/**
 * Oracle admin account multisig info
 * @param {{admin: string}} contract
 * @param {string} network
 * @return {{threshold: number, signers: string[]}|null}
 */
export function useContractConsensus(contract, network) {
    const [info, setInfo] = useState(null)
    const admin = contract?.admin
    useEffect(() => {
        setInfo(null)
        if (!admin)
            return
        let active = true
        fetchContractInfo(admin, network)
            .then(res => active && setInfo({...res, network}))
            .catch(e => console.error(e))
        return () => {
            active = false
        }
    }, [admin, network])
    return info?.admin === admin && info?.network === network ? info : null
}

/**
 * Ticks every second, returns current time
 * @return {number}
 */
export function useClock(interval = 1000) {
    const [now, setNow] = useState(Date.now())
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), interval)
        return () => clearInterval(timer)
    }, [interval])
    return now
}

/**
 * Format the time left until the next expected update
 * @param {number} timeframe
 * @param {number} now
 * @return {{left: string, progress: number}}
 */
export function getUpdateCountdown(timeframe, now) {
    const rest = timeframe - now % timeframe
    const left = Math.ceil(rest / 1000)
    return {
        left: String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0'),
        progress: 100 - rest / timeframe * 100
    }
}

/**
 * @param {number} timestamp
 * @return {string} - HH:MM:SS
 */
export function formatUtcTime(timestamp) {
    if (!timestamp)
        return '--:--:--'
    return new Date(timestamp).toISOString().substring(11, 19)
}

/**
 * Split price into integer part (with thousands separators) and fractional part
 * @param {string|number} price
 * @return {{int: string, fraction: string}}
 */
export function splitPrice(price) {
    const value = typeof price === 'number' ? price : parseFloat(price)
    if (!isFinite(value))
        return {int: '-', fraction: ''}
    const decimals = value >= 100 ? 4 : value >= 1 ? 6 : 8
    const [int, fraction] = value.toFixed(decimals).split('.')
    return {int: Number(int).toLocaleString('en-US'), fraction}
}

/**
 * @param {string|number} price
 * @return {string}
 */
export function formatPrice(price) {
    const {int, fraction} = splitPrice(price)
    return fraction ? int + '.' + fraction : int
}

/**
 * Ticker code of the asset (without issuer); contract-based assets use the code from their metadata
 * @param {string} asset
 * @return {string}
 */
export function getAssetCode(asset) {
    if (!asset)
        return ''
    if (isValidContract(asset))
        return getAssetMeta(asset)?.code || shortAddress(asset)
    return asset.split(':')[0]
}

/**
 * Home domain of a Stellar asset, allows to distinguish assets with the same code
 * @param {string} asset - 'XLM', asset in CODE:ISSUER format, or a contract address
 * @return {string} - Shortened issuer (contract) address if the asset has no home domain
 */
export function getAssetDomain(asset) {
    if (asset === 'XLM')
        return 'stellar.org'
    const meta = getAssetMeta(asset)
    if (meta?.domain)
        return meta.domain
    if (isValidContract(asset))
        return meta?.code ? shortAddress(asset, 4) : '' //the address is already displayed instead of the code
    return shortAddress(asset.split(':')[1], 4)
}

/**
 * Short form of a contract address
 * @param {string} address
 * @param {number} [chars] - Number of characters to keep on each side
 * @return {string}
 */
export function shortAddress(address, chars = 6) {
    return address.substring(0, chars) + '…' + address.substring(address.length - chars)
}

/**
 * @param {{baseAsset: {}}} contract
 * @return {string}
 */
export function getBaseCode(contract) {
    return getBaseAssetCode(contract)
}

/**
 * Explorer link for a contract
 * @param {string} network
 * @param {string} contractId
 * @return {string}
 */
export function explorerContractLink(network, contractId) {
    return `https://stellar.expert/explorer/${network}/contract/${contractId}`
}
