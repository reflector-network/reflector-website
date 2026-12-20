import React, {memo, useCallback, useMemo, useState} from 'react'
import cn from 'classnames'
import integrations from './integrations.json'
import './integrations.scss'

const allCategories = 'All'

export default memo(function IntegrationsSection() {
    const [category, setCategory] = useState(allCategories)
    const [selected, setSelected] = useState(integrations[0]?.title)

    const categories = useMemo(() => {
        const counts = {}
        for (const {category} of integrations) {
            counts[category] = (counts[category] || 0) + 1
        }
        return [[allCategories, integrations.length], ...Object.entries(counts)]
    }, [])

    const visible = useMemo(() => category === allCategories ?
        integrations :
        integrations.filter(i => i.category === category), [category])

    const selectCategory = useCallback(value => {
        setCategory(value)
        const list = value === allCategories ? integrations : integrations.filter(i => i.category === value)
        setSelected(prev => list.some(i => i.title === prev) ? prev : list[0]?.title)
    }, [])

    const current = visible.find(i => i.title === selected)

    return <section className="integrations">
        <div className="section-bg" style={{backgroundImage: 'radial-gradient(circle at 30%,var(--color-primary),transparent)'}}/>
        <div className="container">
            <div className="integrations-header">
                <div className="integrations-title">
                    <h2 className="hero-text">Integrations</h2>
                    <div className="hero-description">applications that use our price feeds</div>
                </div>
                <div className="integrations-categories" role="group" aria-label="Filter by category">
                    {categories.map(([title, count]) => <button key={title} type="button" aria-pressed={category === title}
                                                                className={cn({active: category === title})} onClick={() => selectCategory(title)}>
                        {title} <span className="text-monospace">{count}</span>
                    </button>)}
                </div>
            </div>
            <div className="integrations-layout">
                <div className="integrations-grid">
                    {visible.map(integration => <React.Fragment key={integration.title}>
                        <button type="button" aria-expanded={integration === current}
                                className={cn('integration-tile', {active: integration === current})}
                                onClick={() => setSelected(integration.title)}>
                            <img src={`/vendors/${integration.icon}`} alt=""/>
                            <span>
                                <span className="integration-tile-title">{integration.title}</span>
                                <span className="integration-tile-category">{integration.category}</span>
                            </span>
                        </button>
                        {integration === current && <IntegrationDetails integration={integration} className="integration-expanded"/>}
                    </React.Fragment>)}
                    <a href="/docs/how-it-works" className="integration-tile integration-own">
                        <span className="integration-own-plus">+</span>
                        <span>
                            <span className="integration-tile-title">Your DeFi app</span>
                            <span className="integration-tile-category">How to integrate →</span>
                        </span>
                    </a>
                </div>
                {!!current && <IntegrationDetails integration={current} className="integration-panel"/>}
            </div>
        </div>
    </section>
})

function IntegrationDetails({integration, className}) {
    return <div className={cn('segment integration-details', className)}>
        <img className="integration-details-icon" src={`/vendors/${integration.icon}`} alt=""/>
        <h3>{integration.title}</h3>
        <div className="text-small dimmed">Category: {integration.category}</div>
        <a href={integration.url} target="_blank" rel="noopener" className="integration-details-url">{integration.url}</a>
        {integration.description.split('\n').map(desc => desc.trim()).filter(Boolean)
            .map(desc => <p key={desc}>{desc}</p>)}
    </div>
}
