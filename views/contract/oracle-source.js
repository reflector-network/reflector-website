const meta = {
    pubnet: {
        title: 'Mainnet Assets',
        short: 'Mainnet Assets',
        description: 'Price feeds for assets issued on Stellar Public Network. Calculated based on trades recorded on Stellar Classic DEX and liquidity pools.'
    },
    testnet: {
        title: 'Testnet Assets',
        short: 'Testnet Assets',
        description: 'Test oracle for tokens on Stellar Testnet. Not for use in production.'
    },
    forex: {
        title: 'Foreign Exchange Rates',
        short: 'Foreign Exchange',
        description: 'Fiat currencies exchange rates. Aggregated from multiple central banks and commercial sources.'
    },
    exchanges: {
        title: 'External CEX & DEX',
        short: 'External CEX&DEX',
        description: 'Any cryptocurrency token, from any chain. Quoted based on data from centralized and decentralized exchanges.'
    }
}

export function resolveOracleMeta(oracle) {
    return meta[oracle.dataSource || 'exchanges'] || meta.exchanges
}

export function OracleDescription({oracle}) {
    return resolveOracleMeta(oracle).description
}

export function OracleSource({oracle}) {
    return resolveOracleMeta(oracle).title + ' ' + getOracleTypeName(oracle) + ' Oracle'
}

/**
 * @param {{type: string}} oracle
 * @return {'Beam'|'Pulse'}
 */
export function getOracleTypeName(oracle) {
    return oracle.type === 'oracle_beam' ? 'Beam' : 'Pulse'
}
