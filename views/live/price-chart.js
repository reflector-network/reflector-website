import React, {useCallback, useRef, useState} from 'react'
import {formatPrice, formatUtcTime} from './oracle-feed-hooks'

/**
 * Simple price line chart
 * @param {{timestamp: number, price: number}[]} series - Price points in chronological order
 * @param {string} label - Accessible chart description
 */
export default function PriceChart({series, label}) {
    const [hover, setHover] = useState(null)
    const area = useRef()
    const count = series.length
    const t0 = series[0]?.timestamp || 0
    const t1 = series[count - 1]?.timestamp || 0
    const values = series.map(p => p.price)
    const hi = Math.max(...values)
    const lo = Math.min(...values)
    const span = hi - lo || hi * 0.001 || 1
    const x = ts => t1 > t0 ? (ts - t0) / (t1 - t0) * 100 : 50
    const y = v => 10 + (hi - v) / span * 80
    const points = series.map(p => (x(p.timestamp) * 10).toFixed(1) + ',' + (y(p.price) * 2.4).toFixed(1)).join(' ')

    const onMove = useCallback(e => {
        const rect = area.current.getBoundingClientRect()
        const pos = (e.clientX - rect.left) / rect.width * 100
        let nearest = 0
        series.forEach((p, i) => {
            if (Math.abs(x(p.timestamp) - pos) < Math.abs(x(series[nearest].timestamp) - pos)) {
                nearest = i
            }
        })
        setHover(nearest)
    }, [series])

    if (count < 1)
        return <div className="price-chart-empty dimmed text-small">(no price history available)</div>
    const active = series[hover ?? count - 1]
    return <>
        <div className="price-chart">
            <div className="price-chart-area" ref={area} onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
                <svg viewBox="0 0 1000 240" preserveAspectRatio="none" role="img" aria-label={label}>
                    <path d="M0 24H1000M0 120H1000M0 216H1000" className="price-chart-grid"/>
                    {count > 1 && <polygon points={`0,240 ${points} 1000,240`} className="price-chart-fill"/>}
                    {count > 1 && <polyline points={points} className="price-chart-line"/>}
                </svg>
                <div className="price-chart-cursor" style={{left: x(active.timestamp) + '%'}}/>
                <div className="price-chart-point" style={{left: x(active.timestamp) + '%', top: y(active.price) + '%'}}/>
                <div className="price-chart-tooltip">
                    <span className="dimmed">{formatUtcTime(active.timestamp)} UTC</span>{' '}
                    <span className="text-monospace">{formatPrice(active.price)}</span>
                </div>
            </div>
            <div className="price-chart-y text-monospace">
                <span>{formatPrice(hi)}</span>
                <span>{formatPrice((hi + lo) / 2)}</span>
                <span>{formatPrice(lo)}</span>
            </div>
        </div>
        <div className="price-chart-x text-monospace">
            <span>{formatUtcTime(t0).substring(0, 5)}</span>
            <span>{formatUtcTime(t0 + (t1 - t0) / 2).substring(0, 5)}</span>
            <span>{formatUtcTime(t1).substring(0, 5)} UTC</span>
        </div>
    </>
}
