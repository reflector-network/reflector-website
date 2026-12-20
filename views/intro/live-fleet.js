import React, {useMemo} from 'react'
import {useOracleConfig} from '../live/oracle-feed-hooks'

const fleetTypes = [
    {type: 'oracle', title: 'Pulse', href: '/pulse', note: '5-min feeds · free reads'},
    {type: 'oracle_beam', title: 'Beam', href: '/beam', note: '1-min feeds · pre-paid'},
    {type: 'subscriptions', title: 'Flare', href: '/flare', note: 'price-triggered actions'}
]

/**
 * Active Reflector oracles on Mainnet, grouped by oracle type
 */
export default function LiveFleet() {
    const config = useOracleConfig('public')
    const fleet = useMemo(() => {
        if (!config)
            return null
        const contracts = Object.values(config.contracts)
        return fleetTypes
            .map(f => ({...f, count: contracts.filter(c => c.type === f.type).length}))
            .filter(f => f.count > 0)
    }, [config])

    if (!fleet?.length)
        return <div className="live-fleet"/>
    const total = fleet.reduce((sum, f) => sum + f.count, 0)
    return <div className="live-fleet">
        <div className="live-fleet-total">
            <span className="streaming-indicator"/>
            <span><span className="text-monospace">{total}</span> oracles live on mainnet</span>
        </div>
        <div className="live-fleet-types desktop-only">
            {fleet.map(f => <a key={f.type} href={f.href} className="live-fleet-type">
                <span className="live-fleet-count">{f.count}</span>
                <span>
                    <span className="live-fleet-title">{f.title} {f.count === 1 ? 'oracle' : 'oracles'} <span className="live-fleet-arrow">→</span></span>
                    <span className="live-fleet-note">{f.note}</span>
                </span>
            </a>)}
        </div>
    </div>
}
