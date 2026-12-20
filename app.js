import React from 'react'
import {render} from 'react-dom'
import {createToastNotificationsContainer, initMeta, bindClickNavHandler} from '@stellar-expert/ui-framework'
import Router from './views/router'
import {authorizeExplorerApiRequests} from './views/explorer-api-auth'
import './styles.scss'

window.explorerApiOrigin = 'https://api.stellar.expert'
//API key is needed only where the origin is not allowlisted by the API (local dev); builds without SE_API_TOKEN skip it
if (process.env.SE_API_TOKEN) {
    authorizeExplorerApiRequests(window.explorerApiOrigin, process.env.SE_API_TOKEN)
}
const appContainer = document.createElement('div')

bindClickNavHandler(appContainer)

window.explorerFrontendOrigin = 'https://stellar.expert'

initMeta({
    serviceTitle: 'Reflector / Decentralized price oracle for Stellar Network',
    description: 'decentralized price oracle for Stellar Network'
})

//attach before rendering - components that look themselves up by id on mount (charts) find nothing in a detached tree
document.body.appendChild(appContainer)
render(<Router/>, appContainer)
const preLoader = document.getElementById('pre-loader')
preLoader.parentNode.removeChild(preLoader)
createToastNotificationsContainer()