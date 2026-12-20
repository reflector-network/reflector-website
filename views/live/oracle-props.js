import React from 'react'
import {AssetLink, CopyToClipboard} from '@stellar-expert/ui-framework'
import {explorerContractLink, getTimeframe, shortAddress, useContractConsensus} from './oracle-feed-hooks'

/**
 * Oracle properties as [label, value] pairs
 * @param {{}} contract
 * @param {string} network
 * @param {boolean} [extended] - Include network and feeds count
 * @return {[string, *][]}
 */
export function useOracleProps(contract, network, extended = false) {
    const consensus = useContractConsensus(contract, network)
    const isBeam = contract.type === 'oracle_beam'
    const sampling = Math.round(getTimeframe(contract) / 60000)
    const props = []
    if (extended) {
        props.push(['Network', network === 'public' ? 'Mainnet' : 'Testnet'])
    }
    props.push(['Status', <>live <span className="streaming-indicator"/></>])
    if (extended) {
        props.push(['Feeds', contract.assets?.length || 0])
    }
    props.push(['Consensus', consensus ? `${consensus.threshold}-of-${consensus.signers.length} multisig` : '…'])
    props.push(['Base symbol', <BaseSymbol contract={contract}/>])
    props.push(['Decimals', contract.decimals || 14])
    props.push(['Sampling', sampling === 1 ? '1 minute' : sampling + ' minutes'])
    if (isBeam) {
        props.push(['Heartbeat', formatHeartbeat(contract.heartbeat)])
        if (!extended) {
            props.push(['Fee', 'per call'])
        }
    } else {
        props.push(['Retention', Math.floor((contract.period || 0) / 1000 / 60 / 6) / 10 + ' hours'])
    }
    return props
}

function formatHeartbeat(heartbeat) {
    if (!(heartbeat > 0))
        return '2 hours'
    const minutes = Math.round(heartbeat / 60000)
    if (minutes % 60)
        return minutes + ' minutes'
    return minutes / 60 === 1 ? '1 hour' : minutes / 60 + ' hours'
}

function BaseSymbol({contract}) {
    const {baseAsset} = contract
    if (baseAsset.type === 2)
        return baseAsset.code
    return <AssetLink asset={baseAsset.code} icon={false}/>
}

/**
 * Explorer link to the contract (shortened on mobile)
 */
export function ContractLink({contractId, network, copy = false}) {
    return <span className="contract-link">
        <span className="dimmed">Contract</span>{' '}
        <a className="text-monospace" href={explorerContractLink(network, contractId)} target="_blank" rel="noopener"
           title="Open in StellarExpert explorer">
            <span className="desktop-only">{contractId}</span>
            <span className="mobile-only">{shortAddress(contractId)}</span>
        </a>
        {copy && <CopyToClipboard text={contractId}/>}
    </span>
}
