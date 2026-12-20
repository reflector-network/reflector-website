import React, {useState} from 'react'
import {usePageMetadata} from '@stellar-expert/ui-framework'
import {OracleDescription, OracleSource} from '../contract/oracle-source'
import {BeamDescription, PulseDescription} from './oracle-layout-view'
import NetworkSwitch from './network-switch'
import PriceList from './price-list'
import {ContractLink, useOracleProps} from './oracle-props'
import {formatUtcTime, listPriceOracles, useLatestPrices, useOracleConfig} from './oracle-feed-hooks'
import './oracle-pages.scss'

const latestPricesLimit = 5

export function AllPulseFeedsView() {
    return <AllFeedsView type="pulse"/>
}

export function AllBeamFeedsView() {
    return <AllFeedsView type="beam"/>
}

/**
 * @param {'beam'|'pulse'} type
 * @returns {JSX.Element}
 */
export default function AllFeedsView({type}) {
    const [network, setNetwork] = useState('public')
    const config = useOracleConfig(network)
    const oracles = listPriceOracles(config, type === 'beam' ? 'oracle_beam' : 'oracle')
    const title = type === 'beam' ? 'Beam' : 'Pulse'
    usePageMetadata({
        title: `${title} oracles`,
        description: `Reflector ${title} price oracles for Stellar Network`
    })

    return <div className="container oracle-page">
        <div className="oracle-page-header">
            <h1>/ {title} oracles</h1>
            <NetworkSwitch value={network} onChange={setNetwork}/>
        </div>
        <hr className="flare"/>
        <div className="oracle-type-description">
            {type === 'beam' ? <BeamDescription/> : <PulseDescription/>}
        </div>
        <div className="oracle-cards">
            {!config ? <div className="loader"/> :
                oracles.length ?
                    oracles.map(contract => <OracleCard key={contract.contractId} contract={contract} network={network}/>) :
                    <div className="dimmed text-center space text-small">(no {type} oracles available)</div>}
        </div>
    </div>
}

function OracleCard({contract, network}) {
    const latest = useLatestPrices(contract, network)
    const props = useOracleProps(contract, network)
    const link = `/oracles/${network}/${contract.contractId}`
    const feeds = Math.max(contract.assets?.length || 0, latest?.prices.length || 0)
    const more = latest ? feeds - Math.min(latest.prices.length, latestPricesLimit) : 0
    return <article className="segment oracle-card">
        <div className="oracle-card-main">
            <h2><a href={link}><OracleSource oracle={contract}/></a></h2>
            <p><OracleDescription oracle={contract}/></p>
            <ContractLink contractId={contract.contractId} network={network}/>
            <div className="oracle-card-actions">
                <a href={link} className="oracle-button primary">View {feeds} price feeds →</a>
                {contract.type === 'oracle' &&
                    <a href={`/docs/interface?network=${network}&contract=${contract.contractId}`} className="oracle-button">
                        <i className="icon-puzzle"/> Use it in your contract
                    </a>}
            </div>
        </div>
        <dl className="oracle-card-props">
            {props.map(([label, value]) => <React.Fragment key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
            </React.Fragment>)}
        </dl>
        <div className="oracle-card-prices">
            <div className="oracle-card-prices-header">
                <span>LATEST PRICES</span>
                <span className="text-monospace">{formatUtcTime(latest?.timestamp)} UTC</span>
            </div>
            <PriceList latest={latest} limit={latestPricesLimit}/>
            {more > 0 && <a className="oracle-card-more" href={link}>… and {more} more</a>}
        </div>
    </article>
}
