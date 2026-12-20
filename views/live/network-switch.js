import React from 'react'
import cn from 'classnames'
import './live-feed.scss'

const networks = [
    {value: 'public', title: 'MAINNET'},
    {value: 'testnet', title: 'TESTNET'}
]

/**
 * Segmented Mainnet/Testnet switch
 * @param {string} value
 * @param {function(string)} onChange
 * @param {boolean} [small]
 */
export default function NetworkSwitch({value, onChange, small}) {
    return <div className={cn('network-switch', {small})} role="group" aria-label="Network">
        {networks.map(n => <button key={n.value} type="button" aria-pressed={value === n.value}
                                   className={cn({active: value === n.value})} onClick={() => onChange(n.value)}>
            {n.title}
        </button>)}
    </div>
}
