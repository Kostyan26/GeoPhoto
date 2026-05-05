import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getMarkers, getCategories, getTags } from '../api'
import { useAuth } from '../context/AuthContext'

export default function Home() {
    const mapRef = useRef(null)
    const mapInstanceRef = useRef(null)
    const markersLayerRef = useRef(null)

    const [category, setCategory] = useState('')
    const [minLikes, setMinLikes] = useState('')
    const [tag, setTag] = useState('')
    const [search, setSearch] = useState('')
    const [searchInput, setSearchInput] = useState('')
    const [tagInput, setTagInput] = useState('')
    const [showSuggestions, setShowSuggestions] = useState(false)

    const [categories, setCategories] = useState([])
    const [tags, setTags] = useState([])

    const { user } = useAuth()
    const navigate = useNavigate()

    async function loadMarkers() {
        if (!markersLayerRef.current) return
        const data = await getMarkers({ category, minLikes, tag, search })
        markersLayerRef.current.clearLayers()
        for (let i = 0; i < data.length; i++) {
            const item = data[i]
            const marker = L.marker([item.lat, item.lon])
            let popup = '<div style="min-width:160px">'
            if (item.cover_url) {
                popup += '<img src="' + item.cover_url + '" style="width:100%;height:100px;object-fit:cover;border-radius:4px">'
            }
            popup += '<p class="mb-1 mt-1"><strong>' + item.title + '</strong></p>'
            popup += '<small class="text-muted">' + item.author + ' &middot; &#9829; ' + item.likes + '</small><br>'
            popup += '<a href="/post/' + item.id + '" class="btn btn-sm btn-dark mt-1" style="color:#fff">Открыть</a>'
            popup += '</div>'
            marker.bindPopup(popup)
            markersLayerRef.current.addLayer(marker)
        }
    }

    useEffect(() => {
        if (mapInstanceRef.current) return
        const map = L.map(mapRef.current, { attributionControl: false }).setView([59.9343, 30.3351], 11)
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map)
        mapInstanceRef.current = map
        markersLayerRef.current = L.layerGroup().addTo(map)

        getCategories().then(function(data) { setCategories(data) })
        getTags().then(function(data) { setTags(data) })

        map.on('click', function(e) {
            if (!localStorage.getItem('token')) return
            const lat = e.latlng.lat.toFixed(6)
            const lon = e.latlng.lng.toFixed(6)
            navigate('/create?lat=' + lat + '&lon=' + lon)
        })

        return function() {
            if (mapInstanceRef.current) {
                mapInstanceRef.current.remove()
                mapInstanceRef.current = null
            }
        }
    }, [])

    useEffect(() => {
        loadMarkers()
    }, [category, minLikes, tag, search])

    function handleSearch(e) {
        e.preventDefault()
        setSearch(searchInput)
    }

    function selectTag(t) {
        setTag(t.slug)
        setTagInput(t.name)
        setShowSuggestions(false)
    }

    function clearTag() {
        setTag('')
        setTagInput('')
    }

    const filteredSuggestions = tagInput
        ? tags.filter(function(t) {
            return t.name.toLowerCase().includes(tagInput.toLowerCase())
        }).slice(0, 6)
        : []

    const suggestedTags = tags.slice(0, 5)

    return (
        <>
            <div className="d-flex justify-content-between align-items-center mb-3">
                <h4 className="mb-0">Карта локаций</h4>
                {user && (
                    <Link to="/create" className="btn btn-dark">+ Добавить точку</Link>
                )}
            </div>

            <div className="row g-3">
                <div className="col-md-3">
                    <div className="card p-3" style={{ position: 'sticky', top: '16px' }}>

                        <div className="mb-3">
                            <label className="form-label fw-semibold mb-1">Поиск</label>
                            <form onSubmit={handleSearch} className="d-flex gap-1">
                                <input
                                    type="text"
                                    className="form-control form-control-sm"
                                    placeholder="Название..."
                                    value={searchInput}
                                    onChange={function(e) { setSearchInput(e.target.value) }}
                                />
                                <button type="submit" className="btn btn-sm btn-outline-secondary">&#128269;</button>
                            </form>
                            {search && (
                                <button
                                    className="btn btn-link btn-sm p-0 mt-1 text-secondary"
                                    onClick={function() { setSearch(''); setSearchInput('') }}
                                >
                                    Сбросить
                                </button>
                            )}
                        </div>

                        <div className="mb-3">
                            <label className="form-label fw-semibold mb-1">Теги</label>
                            <div className="position-relative">
                                <input
                                    type="text"
                                    className="form-control form-control-sm"
                                    placeholder="Введите или выберите тег..."
                                    value={tagInput}
                                    onChange={function(e) {
                                        setTagInput(e.target.value)
                                        setShowSuggestions(true)
                                        if (!e.target.value) setTag('')
                                    }}
                                    onFocus={function() { setShowSuggestions(true) }}
                                    onBlur={function() {
                                        setTimeout(function() { setShowSuggestions(false) }, 150)
                                    }}
                                />
                                {showSuggestions && filteredSuggestions.length > 0 && (
                                    <div
                                        className="border rounded bg-white shadow-sm"
                                        style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 1000 }}
                                    >
                                        {filteredSuggestions.map(function(t) {
                                            return (
                                                <div
                                                    key={t.id}
                                                    className="px-3 py-2 text-sm"
                                                    style={{ cursor: 'pointer', fontSize: '14px' }}
                                                    onMouseDown={function() { selectTag(t) }}
                                                >
                                                    #{t.name}
                                                </div>
                                            )
                                        })}
                                    </div>
                                )}
                            </div>

                            {tag && (
                                <div className="mt-2">
                                    <span className="badge bg-dark me-1">#{tagInput}</span>
                                    <button
                                        className="btn btn-link btn-sm p-0 text-danger"
                                        onClick={clearTag}
                                        style={{ fontSize: '12px' }}
                                    >
                                        убрать
                                    </button>
                                </div>
                            )}

                            {!tag && tags.length > 0 && (
                                <div className="mt-2">
                                    <div className="text-muted mb-1" style={{ fontSize: '12px' }}>Популярные:</div>
                                    <div className="d-flex flex-wrap gap-1">
                                        {suggestedTags.map(function(t) {
                                            return (
                                                <span
                                                    key={t.id}
                                                    className="badge bg-secondary"
                                                    style={{ cursor: 'pointer', fontSize: '12px' }}
                                                    onClick={function() { selectTag(t) }}
                                                >
                                                    #{t.name}
                                                </span>
                                            )
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="mb-3">
                            <label className="form-label fw-semibold mb-1">Категория</label>
                            <select
                                className="form-select form-select-sm"
                                value={category}
                                onChange={function(e) { setCategory(e.target.value) }}
                            >
                                <option value="">Все категории</option>
                                {categories.map(function(cat) {
                                    return <option key={cat.id} value={cat.slug}>{cat.name}</option>
                                })}
                            </select>
                        </div>

                        <div>
                            <label className="form-label fw-semibold mb-1">Рейтинг</label>
                            <select
                                className="form-select form-select-sm"
                                value={minLikes}
                                onChange={function(e) { setMinLikes(e.target.value) }}
                            >
                                <option value="">Любой</option>
                                <option value="1">1+ лайков</option>
                                <option value="5">5+ лайков</option>
                                <option value="10">10+ лайков</option>
                                <option value="25">25+ лайков</option>
                            </select>
                        </div>

                    </div>
                </div>

                <div className="col-md-9">
                    <div ref={mapRef} style={{ height: '600px', borderRadius: '8px' }}></div>
                </div>
            </div>
        </>
    )
}
