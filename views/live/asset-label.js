import React from 'react'
import './asset-label.scss'

/**
 * Asset code with the home domain in small font next to it
 * @param {string} code
 * @param {string} [domain] - Empty for symbols that aren't Stellar assets
 */
export default function AssetLabel({code, domain}) {
    return <span className="asset-label">
        <b>{code}</b>
        {!!domain && <span className="asset-domain">{domain}</span>}
    </span>
}
