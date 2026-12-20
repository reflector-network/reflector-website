import {StellarWalletsKit, Networks, SwkAppDarkTheme} from '@creit.tech/stellar-wallets-kit'
import {AlbedoModule, ALBEDO_ID} from '@creit.tech/stellar-wallets-kit/modules/albedo'
import {VarialModule} from '@creit.tech/stellar-wallets-kit/modules/varial'
import {LobstrModule} from '@creit.tech/stellar-wallets-kit/modules/lobstr'
import {xBullModule} from '@creit.tech/stellar-wallets-kit/modules/xbull'
import './wallet.scss'

//wallets kit v2 is a static singleton configured once
StellarWalletsKit.init({
    network: Networks.PUBLIC,
    theme: SwkAppDarkTheme,
    selectedWalletId: ALBEDO_ID,
    modules: [
        new AlbedoModule(),
        new VarialModule(),
        new LobstrModule(),
        new xBullModule()
    ]
})

let connected

/**
 * @param {'default'|'enforceWalletSelection'|'readonly'} mode
 * @return {Promise<{address: string, kit: typeof StellarWalletsKit}>}
 */
export function connectWalletsKit(mode = 'default') {
    if (mode === 'readonly') {
        const address = getCurrentAccount()
        if (address)
            return Promise.resolve({address, kit: null})
    }
    if (connected && mode !== 'enforceWalletSelection')
        return Promise.resolve(connected)
    return StellarWalletsKit.authModal()
        .then(({address}) => {
            localStorage.setItem('authenticated', address)
            connected = {kit: StellarWalletsKit, address}
            return connected
        })
        .catch(e => {
            //the kit rejects with plain {code, message} objects, including when the user closes the modal
            throw new Error(e?.message || 'Failed to connect the wallet')
        })
}

export function getCurrentAccount() {
    return localStorage.getItem('authenticated')
}
