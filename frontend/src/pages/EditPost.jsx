import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getPost, getCategories, getTags, createTag, updatePost } from '../api'
import { useAuth } from '../context/AuthContext'

export default function EditPost() {
    const { id } = useParams()
    const navigate = useNavigate()
    const { user } = useAuth()

    const mapRef = useRef(null)
    const mapInstanceRef = useRef(null)
    const markerRef = useRef(null)

    const [ready, setReady] = useState(false)
    const [error, setError] = useState('')

    const [title, setTitle] = useState('')
    const [description, setDescription] = useState('')
    const [categoryId, setCategoryId] = useState('')
    const [lat, setLat] = useState('')
    const [lon, setLon] = useState('')
    const [cameraModel, setCameraModel] = useState('')
    const [iso, setIso] = useState('')
    const [shutterSpeed, setShutterSpeed] = useState('')
    const [aperture, setAperture] = useState('')
    const [focalLength, setFocalLength] = useState('')
    const [shotAt, setShotAt] = useState('')
    const [selectedTags, setSelectedTags] = useState([])
    const [newTagName, setNewTagName] = useState('')

    const [categories, setCategories] = useState([])
    const [tags, setTags] = useState([])

    useEffect(() => {
        Promise.all([getPost(id), getCategories(), getTags()]).then(function(results) {
            const post = results[0]
            const cats = results[1]
            const allTags = results[2]

            if (post.error) {
                setError(post.error)
                return
            }

            if (user && user.id !== post.author_id && !user.is_staff) {
                navigate('/post/' + id)
                return
            }

            setTitle(post.title || '')
            setDescription(post.description || '')
            setCategoryId(post.category_id || '')
            setLat(post.latitude || '')
            setLon(post.longitude || '')
            setCameraModel(post.camera_model || '')
            setIso(post.iso || '')
            setShutterSpeed(post.shutter_speed || '')
            setAperture(post.aperture || '')
            setFocalLength(post.focal_length || '')
            setShotAt(post.shot_at ? post.shot_at.slice(0, 16) : '')
            setSelectedTags((post.tags || []).map(function(t) { return t.id }))

            setCategories(cats)
            setTags(allTags)
            setReady(true)
        })
    }, [id])

    useEffect(() => {
        if (!ready || mapInstanceRef.current) return

        const initLat = parseFloat(lat) || 59.9343
        const initLon = parseFloat(lon) || 30.3351

        const map = L.map(mapRef.current, { attributionControl: false }).setView([initLat, initLon], 13)
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map)
        mapInstanceRef.current = map

        const marker = L.marker([initLat, initLon], { draggable: true }).addTo(map)
        markerRef.current = marker

        marker.on('dragend', function() {
            const pos = marker.getLatLng()
            setLat(pos.lat.toFixed(6))
            setLon(pos.lng.toFixed(6))
        })

        map.on('click', function(e) {
            const pos = e.latlng
            marker.setLatLng(pos)
            setLat(pos.lat.toFixed(6))
            setLon(pos.lng.toFixed(6))
        })

        return function() {
            if (mapInstanceRef.current) {
                mapInstanceRef.current.remove()
                mapInstanceRef.current = null
            }
        }
    }, [ready])

    function toggleTag(tagId) {
        setSelectedTags(function(prev) {
            if (prev.includes(tagId)) {
                return prev.filter(function(t) { return t !== tagId })
            }
            return [...prev, tagId]
        })
    }

    async function handleAddTag(e) {
        e.preventDefault()
        if (!newTagName.trim()) return
        const data = await createTag(newTagName)
        if (!data.error) {
            setTags(function(prev) { return [...prev, data] })
            setSelectedTags(function(prev) { return [...prev, data.id] })
            setNewTagName('')
        }
    }

    async function handleSubmit(e) {
        e.preventDefault()
        setError('')
        const data = await updatePost(id, {
            title,
            description,
            category_id: categoryId || null,
            latitude: lat,
            longitude: lon,
            camera_model: cameraModel,
            iso: iso || null,
            shutter_speed: shutterSpeed,
            aperture,
            focal_length: focalLength,
            shot_at: shotAt || null,
            tags: selectedTags,
        })
        if (data.error) {
            setError(data.error)
            return
        }
        navigate('/post/' + id)
    }

    if (error && !ready) return <div className="alert alert-danger">{error}</div>
    if (!ready) return <div className="text-center mt-5">Загрузка...</div>

    return (
        <div className="row g-4">
            <div className="col-md-5">
                <h5 className="mb-2">Место съёмки</h5>
                <div ref={mapRef} style={{ height: '350px', borderRadius: '6px' }}></div>
                <div className="mt-2 text-muted small">Координаты: {lat}, {lon}</div>
            </div>

            <div className="col-md-7">
                <h4>Редактировать публикацию</h4>
                {error && <div className="alert alert-danger py-2">{error}</div>}
                <form onSubmit={handleSubmit}>
                    <div className="mb-3">
                        <label className="form-label">Название *</label>
                        <input type="text" className="form-control" value={title}
                            onChange={function(e) { setTitle(e.target.value) }} required />
                    </div>
                    <div className="mb-3">
                        <label className="form-label">Описание</label>
                        <textarea className="form-control" rows="3" value={description}
                            onChange={function(e) { setDescription(e.target.value) }} />
                    </div>
                    <div className="mb-3">
                        <label className="form-label">Категория</label>
                        <select className="form-select" value={categoryId}
                            onChange={function(e) { setCategoryId(e.target.value) }}>
                            <option value="">Без категории</option>
                            {categories.map(function(cat) {
                                return <option key={cat.id} value={cat.id}>{cat.name}</option>
                            })}
                        </select>
                    </div>
                    <div className="mb-3">
                        <label className="form-label">Теги</label>
                        <div className="d-flex flex-wrap gap-2 mb-2">
                            {tags.map(function(t) {
                                const active = selectedTags.includes(t.id)
                                return (
                                    <button key={t.id} type="button"
                                        className={'btn btn-sm ' + (active ? 'btn-dark' : 'btn-outline-secondary')}
                                        onClick={function() { toggleTag(t.id) }}>
                                        #{t.name}
                                    </button>
                                )
                            })}
                        </div>
                        <div className="d-flex gap-2">
                            <input type="text" className="form-control form-control-sm"
                                placeholder="Новый тег..."
                                value={newTagName}
                                onChange={function(e) { setNewTagName(e.target.value) }} />
                            <button type="button" className="btn btn-outline-secondary btn-sm"
                                onClick={handleAddTag}>
                                Добавить
                            </button>
                        </div>
                    </div>
                    <div className="row g-2 mb-3">
                        <div className="col-6">
                            <label className="form-label">Камера</label>
                            <input type="text" className="form-control" value={cameraModel}
                                onChange={function(e) { setCameraModel(e.target.value) }} />
                        </div>
                        <div className="col-6">
                            <label className="form-label">ISO</label>
                            <input type="number" className="form-control" value={iso}
                                onChange={function(e) { setIso(e.target.value) }} />
                        </div>
                        <div className="col-4">
                            <label className="form-label">Выдержка</label>
                            <input type="text" className="form-control" placeholder="1/250" value={shutterSpeed}
                                onChange={function(e) { setShutterSpeed(e.target.value) }} />
                        </div>
                        <div className="col-4">
                            <label className="form-label">Диафрагма</label>
                            <input type="text" className="form-control" placeholder="f/2.8" value={aperture}
                                onChange={function(e) { setAperture(e.target.value) }} />
                        </div>
                        <div className="col-4">
                            <label className="form-label">Фокус</label>
                            <input type="text" className="form-control" placeholder="50mm" value={focalLength}
                                onChange={function(e) { setFocalLength(e.target.value) }} />
                        </div>
                        <div className="col-12">
                            <label className="form-label">Дата съёмки</label>
                            <input type="datetime-local" className="form-control" value={shotAt}
                                onChange={function(e) { setShotAt(e.target.value) }} />
                        </div>
                    </div>
                    <div className="d-flex gap-2">
                        <button type="submit" className="btn btn-dark">Сохранить</button>
                        <button type="button" className="btn btn-outline-secondary"
                            onClick={function() { navigate('/post/' + id) }}>
                            Отмена
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
