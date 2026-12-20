import React from 'react'
import {formatUtcTime, getUpdateCountdown, useClock} from './oracle-feed-hooks'

/**
 * Last update time with a countdown to the next expected oracle update
 * @param {number} [timestamp] - Last update timestamp
 * @param {number} timeframe - Update period, in milliseconds
 */
export default function UpdateCountdown({timestamp, timeframe}) {
    const now = useClock()
    const {left, progress} = getUpdateCountdown(timeframe, now)
    return <div className="update-countdown">
        <div className="update-countdown-text">
            <span>Updated <span className="text-monospace">{formatUtcTime(timestamp)} UTC</span></span>
            <span>next in <span className="text-monospace">{left}</span></span>
        </div>
        <div className="update-countdown-bar">
            <div style={{width: progress.toFixed(1) + '%'}}/>
        </div>
    </div>
}
