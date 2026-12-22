import React from 'react'
import cn from 'classnames'
import AssetLabel from './asset-label'
import {getAssetCode, getAssetDomain, splitPrice} from './oracle-feed-hooks'

/**
 * Latest prices list
 * @param {{timestamp: number, prices: {asset: string, price: string}[]}|null} latest
 * @param {number} [limit] - Show only first N prices
 * @param {string} [className]
 */
export default function PriceList({latest, limit, className}) {
    if (!latest)
        return <div className={cn('price-list', className)}>
            <div className="loader"/>
        </div>
    const prices = limit ? latest.prices.slice(0, limit) : latest.prices
    return <div className={cn('price-list', className)} key={latest.timestamp}>
        {!prices.length && <div className="dimmed text-small">
            {latest.error ? '(failed to load price updates)' : '(no recent price updates)'}
        </div>}
        {prices.map(p => <PriceRow key={p.asset} {...p}/>)}
    </div>
}

export function PriceRow({asset, price, type}) {
    const {int, fraction} = splitPrice(price)
    return <div className="price-row" title={asset}>
        <AssetLabel code={getAssetCode(asset)} domain={type === 'Stellar' ? getAssetDomain(asset) : ''}/>
        <span className="text-monospace">{int}{!!fraction && <span className="price-fraction">.{fraction}</span>}</span>
    </div>
}
