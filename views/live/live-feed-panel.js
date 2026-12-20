import React, {useMemo, useState} from 'react'
import cn from 'classnames'
import {OracleDescription, getOracleTypeName, resolveOracleMeta} from '../contract/oracle-source'
import NetworkSwitch from './network-switch'
import PriceList from './price-list'
import UpdateCountdown from './update-countdown'
import {getBaseCode, getTimeframe, listPriceOracles, shortAddress, useLatestPrices, useOracleConfig} from './oracle-feed-hooks'
import './live-feed.scss'

/**
 * Live price feed widget with a tab for every price oracle
 */
export default function LiveFeedPanel() {
    const [network, setNetwork] = useState('public')
    const [selected, setSelected] = useState()
    const config = useOracleConfig(network)
    const oracles = useMemo(() => listPriceOracles(config), [config])
    const contract = oracles.find(o => o.contractId === selected) || oracles[0]
    const latest = useLatestPrices(contract, network)

    return <div className="live-feed">
        <div className="live-feed-header">
            <h3>Live price feed <span className="streaming-indicator desktop-only"/></h3>
            <NetworkSwitch value={network} onChange={setNetwork} small/>
        </div>
        {!config ? <div className="live-feed-loading"><div className="loader"/></div> : <>
            <div className="live-feed-tabs" role="tablist">
                {oracles.map(o => <button key={o.contractId} type="button" role="tab" aria-selected={o === contract}
                                          className={cn({active: o === contract})} onClick={() => setSelected(o.contractId)}>
                    <span className="live-feed-tab-title">{resolveOracleMeta(o).short}</span>
                    <span className="live-feed-tab-info">
                        <span>{getOracleTypeName(o)}</span>
                        <span>{o.assets?.length || 0}</span>
                    </span>
                </button>)}
            </div>
            {contract ? <>
                <p className="live-feed-description"><OracleDescription oracle={contract}/></p>
                <div className="live-feed-meta">
                    <span className="live-feed-contract">
                        Contract <a href={`/oracles/${network}/${contract.contractId}`} className="text-monospace">{shortAddress(contract.contractId)}</a>
                    </span>
                    <span>Base <span className="live-feed-value">{getBaseCode(contract)}</span></span>
                    <span>{Math.round(getTimeframe(contract) / 60000)} min sampling</span>
                </div>
                <PriceList latest={latest} className="live-feed-prices"/>
                <div className="live-feed-footer">
                    <UpdateCountdown timestamp={latest?.timestamp} timeframe={getTimeframe(contract)}/>
                    <a href={`/oracles/${network}/${contract.contractId}`} className="live-feed-open">OPEN FEED →</a>
                </div>
            </> : <div className="dimmed text-center double-space text-small">(no price oracles available)</div>}
        </>}
    </div>
}
