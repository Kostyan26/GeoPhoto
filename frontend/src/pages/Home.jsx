import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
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

        if (user) {
            map.on('click', function(e) {
                const lat = e.latlng.lat.toFixed(6)
                const lon = e.latlng.lng.toFixed(6)
                navigate('/create?lat=' + lat + '&lon=' + lon)
            })
        }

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

    return (
        <>
            <div className="d-flex justify-content-between align-items-center mb-3">
                <h4 className="mb-0">Карта локаций</h4>
                {user && (
                    <a href="/create" className="btn btn-dark">+ Добавить точку</a>
                )}
            </div>

            <form className="d-flex gap-2 mb-3 flex-wrap align-items-center" onSubmit={handleSearch}>
                <input
                    type="text"
                    className="form-control w-auto"
                    placeholder="Поиск по названию..."
                    value={searchInput}
                    onChange={function(e) { setSearchInput(e.target.value) }}
                />
                <button type="submit" className="btn btn-outline-secondary">Найти</button>

                <select
                    className="form-select w-auto"
                    value={category}
                    onChange={function(e) { setCategory(e.target.value) }}
                >
                    <option value="">Все категории</option>
                    {categories.map(function(cat) {
                        return <option key={cat.id} value={cat.slug}>{cat.name}</option>
                    })}
                </select>

                <select
                    className="form-select w-auto"
                    value={tag}
                    onChange={function(e) { setTag(e.target.value) }}
                >
                    <option value="">Все теги</option>
                    {tags.map(function(t) {
                        return <option key={t.id} value={t.slug}>{t.name}</option>
                    })}
                </select>

                <select
                    className="form-select w-auto"
                    value={minLikes}
                    onChange={function(e) { setMinLikes(e.target.value) }}
                >
                    <option value="">Любой рейтинг</option>
                    <option value="1">1+ лайков</option>
                    <option value="5">5+ лайков</option>
                    <option value="10">10+ лайков</option>
                    <option value="25">25+ лайков</option>
                </select>
            </form>

            <div ref={mapRef} id="map"></div>
        </>
    )
}
