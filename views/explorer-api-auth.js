/**
 * Attach the StellarExpert API key to every request sent to the API origin.
 * Wraps the global fetch, so requests made by ui-framework and contract-client get the key as well.
 * @param {string} apiOrigin - StellarExpert API origin
 * @param {string} token - API key
 */
export function authorizeExplorerApiRequests(apiOrigin, token) {
    const originalFetch = window.fetch.bind(window)
    window.fetch = function (input, init) {
        const url = typeof input === 'string' ? input : (input instanceof URL ? input.href : input.url)
        if (!url.startsWith(apiOrigin + '/'))
            return originalFetch(input, init)
        const request = new Request(input, init)
        request.headers.set('Authorization', 'Bearer ' + token)
        return originalFetch(request)
    }
}
