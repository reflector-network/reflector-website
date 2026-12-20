import React, {useEffect, useMemo, useRef, useState} from 'react'
import {getAssetCode, getBaseCode, listPriceOracles, splitPrice, useLatestPrices, useOracleConfig} from '../live/oracle-feed-hooks'

/**
 * Scrolling ticker with the latest prices from the CEX & DEX Pulse oracle
 */
export default function PriceTicker() {
    const config = useOracleConfig('public')
    const contract = useMemo(() => {
        const oracles = listPriceOracles(config, 'oracle')
        return oracles.find(o => (o.dataSource || 'exchanges') === 'exchanges') || oracles[0]
    }, [config])
    const latest = useLatestPrices(contract, 'public')
    const copies = useTickerCopies()
    if (!latest?.prices.length)
        return null
    const base = getBaseCode(contract)
    const items = latest.prices.map(p => {
        const {int, fraction} = splitPrice(p.price)
        return <span key={p.asset} className="price-ticker-item">
            <b>{getAssetCode(p.asset)}</b>{' '}
            <span className="text-monospace">{int}<span className="price-fraction">.{fraction}</span></span>{' '}
            <span className="price-ticker-base">{base}</span>
        </span>
    })
    //the track scrolls by one set of prices per loop, the following sets fill the rest of the band
    return <div className="price-ticker" aria-label="Latest prices" ref={copies.containerRef}>
        <div className="price-ticker-track" style={{'--ticker-copies': copies.count}}>
            {Array.from({length: copies.count}, (_, i) =>
                <span key={i} className="price-ticker-set" ref={i === 0 ? copies.setRef : undefined}
                      aria-hidden={i > 0 ? 'true' : undefined}>{items}</span>)}
        </div>
    </div>
}

/**
 * Number of price sets needed to keep the band filled while the track scrolls by one set
 * @return {{count: number, containerRef: function, setRef: function}}
 */
function useTickerCopies() {
    const [count, setCount] = useState(2)
    const [container, setContainer] = useState(null)
    const [set, setSet] = useState(null)
    useEffect(() => {
        if (!container || !set)
            return
        const update = () => {
            const setWidth = set.offsetWidth //layout width, unaffected by the band rotation
            if (setWidth > 0) {
                setCount(Math.max(2, Math.ceil(container.clientWidth / setWidth) + 1))
            }
        }
        const observer = new ResizeObserver(update)
        observer.observe(container)
        observer.observe(set)
        return () => observer.disconnect()
    }, [container, set])
    return {count, containerRef: setContainer, setRef: setSet}
}
