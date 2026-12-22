import React, {useMemo, useState} from 'react'
import cn from 'classnames'
import {Dropdown, usePageMetadata, useParams} from '@stellar-expert/ui-framework'
import {OracleDescription, OracleSource, getOracleTypeName} from '../contract/oracle-source'
import {BeamDescription, PulseDescription} from './oracle-layout-view'
import {ContractLink, useOracleProps} from './oracle-props'
import AssetLabel from './asset-label'
import PriceChart from './price-chart'
import UpdateCountdown from './update-countdown'
import {formatPrice, formatUtcTime, getAssetCode, getAssetDomain, getBaseCode, getTimeframe, splitPrice, useFeedHistory, useOracleConfig} from './oracle-feed-hooks'
import './oracle-pages.scss'

export default function OracleFeedView() {
    const {network, address} = useParams()
    const config = useOracleConfig(network)
    const contract = config?.contracts[address]
    usePageMetadata({
        title: contract ? `${getOracleTypeName(contract)} oracle ${address}` : 'Oracle',
        description: contract ? `Reflector price feeds for ${getOracleTypeName(contract)} oracle ${address}` : ''
    })

    if (!config)
        return <div className="container oracle-page"><div className="loader"/></div>
    if (!contract)
        return <div className="container oracle-page">
            <div className="segment text-center">
                <h2>Oracle not found</h2>
                <p className="dimmed">Contract {address} is not a Reflector oracle on {network === 'public' ? 'Mainnet' : 'Testnet'}.</p>
                <a href="/pulse">← ALL PULSE ORACLES</a>
            </div>
        </div>
    return <OracleDetails contract={contract} network={network}/>
}

function OracleDetails({contract, network}) {
    const isBeam = contract.type === 'oracle_beam'
    const props = useOracleProps(contract, network, true)
    return <div className="container oracle-page oracle-details">
        <div className="segment oracle-details-header">
            <div className="oracle-details-title">
                <a href={isBeam ? '/beam' : '/pulse'} className="oracle-back">← ALL {isBeam ? 'BEAM' : 'PULSE'} ORACLES</a>
                <h1>/ <OracleSource oracle={contract}/></h1>
                <p><OracleDescription oracle={contract}/></p>
                <ContractLink contractId={contract.contractId} network={network} copy/>
            </div>
            <div className="oracle-details-info">
                <dl>
                    {props.map(([label, value]) => <div key={label}>
                        <dt>{label}</dt>
                        <dd>{value}</dd>
                    </div>)}
                </dl>
                {!isBeam && <div className="oracle-details-links">
                    <a href={`/docs/interface?network=${network}&contract=${contract.contractId}`}>
                        <i className="icon-puzzle"/> USE IT IN YOUR SMART CONTRACT
                    </a>
                    {network === 'public' && <a href={`/oracles/${network}/${contract.contractId}/extend`}>
                        <i className="icon-clock"/> SPONSOR FEEDS
                    </a>}
                </div>}
            </div>
        </div>
        <OracleFeedExplorer contract={contract} network={network}/>
        <div className="segment oracle-type-description">
            {isBeam ? <BeamDescription/> : <PulseDescription/>}
        </div>
    </div>
}

function OracleFeedExplorer({contract, network}) {
    const history = useFeedHistory(contract, network, contract.type === 'oracle_beam' ? 60 : 20)
    const [selected, setSelected] = useState()
    const base = getBaseCode(contract)

    const assets = useMemo(() => {
        const keys = (contract.assets || []).map(a => a.code)
        const stellarAssets = new Set((contract.assets || []).filter(a => a.type === 1).map(a => a.code))
        for (const update of history || []) {
            for (const key of Object.keys(update.prices)) {
                if (!keys.includes(key)) {
                    keys.push(key)
                }
            }
        }
        return keys.map(key => {
            const series = []
            for (const update of history || []) {
                const price = update.prices[key]
                if (price !== undefined) {
                    series.push({timestamp: update.timestamp, price: parseFloat(price)})
                }
            }
            return {
                key,
                code: getAssetCode(key),
                domain: stellarAssets.has(key) ? getAssetDomain(key) : '',
                series //in reverse chronological order
            }
        })
            //recently quoted assets first, assets without quotes last (stable sort keeps the config order for ties)
            .sort((a, b) => (b.series[0]?.timestamp || 0) - (a.series[0]?.timestamp || 0))
    }, [contract, history])

    const current = assets.find(a => a.key === selected) || assets.find(a => a.series.length) || assets[0]
    const dropdownOptions = useMemo(() => assets.map(a => ({value: a.key, title: <AssetLabel code={a.code} domain={a.domain}/>})), [assets])

    if (!history)
        return <div className="segment"><div className="loader"/></div>
    if (!current)
        return <div className="segment dimmed text-center">(no price feeds)</div>

    const latest = current.series[0]
    const chronological = [...current.series].reverse()
    const values = current.series.map(p => p.price)
    const hi = values.length ? Math.max(...values) : 0
    const lo = values.length ? Math.min(...values) : 0
    const stats = values.length ? [
        ['HIGH', formatPrice(hi)],
        ['LOW', formatPrice(lo)],
        ['AVERAGE', formatPrice(values.reduce((sum, v) => sum + v, 0) / values.length)],
        ['RANGE', lo > 0 ? ((hi - lo) / lo * 100).toFixed(2) + '%' : '-']
    ] : []

    return <div className="oracle-feed-explorer">
        <div className="segment oracle-assets desktop-only">
            <div className="oracle-assets-header">
                <h2>Price feeds</h2>
                <span className="text-monospace">{formatUtcTime(history[0]?.timestamp)} UTC</span>
            </div>
            <div className="oracle-assets-list">
                {assets.map(a => <button key={a.key} type="button" aria-pressed={a === current} title={a.key}
                                         className={cn({active: a === current})} onClick={() => setSelected(a.key)}>
                    <AssetLabel code={a.code} domain={a.domain}/>
                    <span className="oracle-asset-price">
                        <PriceValue price={a.series[0]?.price}/>
                        <PriceChange series={a.series}/>
                    </span>
                </button>)}
            </div>
        </div>
        <div className="segment oracle-chart">
            <div className="oracle-chart-header">
                <div className="oracle-chart-symbol">
                    <h2 className="desktop-only" title={current.key}>
                        {current.code}{' '}
                        {!!current.domain && <span className="asset-domain">{current.domain}</span>}
                    </h2>
                    <h2 className="mobile-only">
                        <Dropdown options={dropdownOptions} value={current.key} title={current.code} onChange={setSelected}/>
                        {!!current.domain && <span className="asset-domain">{current.domain}</span>}
                    </h2>
                    <div className="oracle-chart-price text-monospace">
                        {latest ? <PriceValue price={latest.price} base={base}/> : '—'}
                    </div>
                </div>
                <UpdateCountdown timestamp={history[0]?.timestamp} timeframe={getTimeframe(contract)}/>
            </div>
            <PriceChart series={chronological}
                        label={`${current.code}${current.domain ? ` (${current.domain})` : ''} price in ${base} over the last ${chronological.length} updates`}/>
            {stats.length > 0 && <dl className="oracle-chart-stats">
                {stats.map(([label, value]) => <div key={label}>
                    <dt>{label}</dt>
                    <dd className="text-monospace">{value}</dd>
                </div>)}
            </dl>}
            <div className="oracle-history-header">
                <h3>Recent updates</h3>
                <a href={`https://stellar.expert/explorer/${network}/account/${contract.admin}`} target="_blank" rel="noopener">
                    Check oracle history on-chain <i className="icon-open-new-window"/>
                </a>
            </div>
            <div className="oracle-history">
                <table>
                    <thead>
                    <tr>
                        <th scope="col">TIME (UTC)</th>
                        <th scope="col">PRICE, {base}</th>
                        <th scope="col">CHANGE</th>
                    </tr>
                    </thead>
                    <tbody>
                    {current.series.map((p, i) => <tr key={p.timestamp}>
                        <th scope="row" className="text-monospace">{formatUtcTime(p.timestamp)}</th>
                        <td className="text-monospace"><PriceValue price={p.price}/></td>
                        <td className="text-monospace"><PriceChange series={current.series.slice(i)}/></td>
                    </tr>)}
                    </tbody>
                </table>
            </div>
        </div>
    </div>
}

/**
 * @param {number} price
 * @param {string} [base] - Add currency sign for USD-based prices
 */
function PriceValue({price, base}) {
    if (price === undefined)
        return <span className="dimmed">—</span>
    const {int, fraction} = splitPrice(price)
    const usd = base === 'USD' || base === 'USDC'
    return <span>
        {usd && '$'}{int}<span className="price-fraction">.{fraction}</span>
        {!!base && !usd && <span className="price-base"> {base}</span>}
    </span>
}

/**
 * Change between the latest and previous price
 * @param {{price: number}[]} series - Prices in reverse chronological order
 */
function PriceChange({series}) {
    if (series.length < 2 || !(series[1].price > 0))
        return <span className="price-change">—</span>
    const delta = (series[0].price / series[1].price - 1) * 100
    return <span className="price-change">{delta >= 0 ? '▲' : '▼'} {Math.abs(delta).toFixed(2)}%</span>
}
