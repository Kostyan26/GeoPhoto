import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { getCategories, getTags, createPost, createTag } from '../api'

export default function CreatePost() {
    const [searchParams] = useSearchParams()
    const navigate = useNavigate()

    const mapRef = useRef(null)
    const mapInstanceRef = useRef(null)
    const markerRef = useRef(null)

    const [lat, setLat] = useState(searchParams.get('lat') || '59.934300')
    const [lon, setLon] = useState(searchParams.get('lon') || '30.335100')
    const [title, setTitle] = useState('')
    const [description, setDescription] = useState('')
    const [categoryId, setCategoryId] = useState('')
    const [cameraModel, setCameraModel] = useState('')
    const [iso, setIso] = useState('')
    const [shutterSpeed, setShutterSpeed] = useState('')
    const [aperture, setAperture] = useState('')
    const [focalLength, setFocalLength] = useState('')
    const [shotAt, setShotAt] = useState('')
    const [selectedTags, setSelectedTags] = useState([])
    const [newTagName, setNewTagName] = useState('')
    const [photos, setPhotos] = useState(null)
    const [error, setError] = useState('')

    const [categories, setCategories] = useState([])
    const [tags, setTags] = useState([])

    useEffect(() => {
        getCategories().then(function(data) { setCategories(data) })
        getTags().then(function(data) { setTags(data) })
    }, [])

    useEffect(() => {
        if (mapInstanceRef.current) return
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
    }, [])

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
        if (!lat || !lon) {
            setError('Выберите точку на карте')
            return
        }
        const formData = new FormData()
        formData.append('title', title)
        formData.append('description', description)
        formData.append('latitude', lat)
        formData.append('longitude', lon)
        if (categoryId) formData.append('category_id', categoryId)
        if (cameraModel) formData.append('camera_model', cameraModel)
        if (iso) formData.append('iso', iso)
        if (shutterSpeed) formData.append('shutter_speed', shutterSpeed)
        if (aperture) formData.append('aperture', aperture)
        if (focalLength) formData.append('focal_length', focalLength)
        if (shotAt) formData.append('shot_at', shotAt)
        for (let i = 0; i < selectedTags.length; i++) {
            formData.append('tags', selectedTags[i])
        }
        if (photos) {
            for (let i = 0; i < photos.length; i++) {
                formData.append('photos', photos[i])
            }
        }
        const data = await createPost(formData)
        if (data.error) {
            setError(data.error)
            return
        }
        navigate('/post/' + data.id)
    }

    return (
        <div className="row g-4">
            <div className="col-md-5">
                <h5 className="mb-2">Выберите место на карте</h5>
                <div ref={mapRef} id="map-picker" style={{ height: '350px', borderRadius: '6px' }}></div>
                <div className="mt-2 text-muted small">
                    Координаты: {lat}, {lon}
                </div>
            </div>

            <div className="col-md-7">
                <h4>Новая точка</h4>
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
                                    <button
                                        key={t.id}
                                        type="button"
                                        className={'btn btn-sm ' + (active ? 'btn-dark' : 'btn-outline-secondary')}
                                        onClick={function() { toggleTag(t.id) }}
                                    >
                                        #{t.name}
                                    </button>
                                )
                            })}
                        </div>
                        <div className="d-flex gap-2">
                            <input
                                type="text"
                                className="form-control form-control-sm"
                                placeholder="Новый тег..."
                                value={newTagName}
                                onChange={function(e) { setNewTagName(e.target.value) }}
                            />
                            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={handleAddTag}>
                                Добавить
                            </button>
                        </div>
                    </div>
                    <div className="mb-3">
                        <label className="form-label">Фотографии</label>
                        <input type="file" className="form-control" multiple accept="image/*"
                            onChange={function(e) { setPhotos(e.target.files) }} />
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
                    <button type="submit" className="btn btn-dark">Добавить точку</button>
                </form>
            </div>
        </div>
    )
}
