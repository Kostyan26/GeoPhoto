import { useEffect, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { getPost, getComments, toggleLike, addComment, deleteComment, deletePost } from '../api'
import { useAuth } from '../context/AuthContext'

export default function PostDetail() {
    const { id } = useParams()
    const { user } = useAuth()
    const navigate = useNavigate()

    const [post, setPost] = useState(null)
    const [comments, setComments] = useState([])
    const [liked, setLiked] = useState(false)
    const [likesCount, setLikesCount] = useState(0)
    const [commentText, setCommentText] = useState('')
    const [replyTo, setReplyTo] = useState(null)
    const [replyText, setReplyText] = useState('')
    const [lightbox, setLightbox] = useState(null)
    const [activePhoto, setActivePhoto] = useState(0)

    useEffect(() => {
        function onKey(e) {
            if (e.key === 'Escape') setLightbox(null)
        }
        document.addEventListener('keydown', onKey)
        return function() { document.removeEventListener('keydown', onKey) }
    }, [])

    useEffect(() => {
        getPost(id).then(function(data) {
            setPost(data)
            setLikesCount(parseInt(data.likes_count) || 0)
            setLiked(data.user_liked || false)
        })
        getComments(id).then(function(data) {
            setComments(data)
        })
    }, [id])

    async function handleLike() {
        const data = await toggleLike(id)
        setLiked(data.liked)
        setLikesCount(data.count)
    }

    async function handleComment(e) {
        e.preventDefault()
        if (!commentText.trim()) return
        const data = await addComment(id, commentText, null)
        if (!data.error) {
            data.replies = []
            setComments(function(prev) { return [...prev, data] })
            setCommentText('')
        }
    }

    async function handleReply(e, parentId) {
        e.preventDefault()
        if (!replyText.trim()) return
        const data = await addComment(id, replyText, parentId)
        if (!data.error) {
            setComments(function(prev) {
                return prev.map(function(c) {
                    if (c.id === parentId) {
                        return { ...c, replies: [...(c.replies || []), data] }
                    }
                    return c
                })
            })
            setReplyTo(null)
            setReplyText('')
        }
    }

    async function handleDeleteComment(commentId) {
        await deleteComment(commentId)
        setComments(function(prev) {
            return prev.filter(function(c) {
                return c.id !== commentId
            }).map(function(c) {
                return { ...c, replies: (c.replies || []).filter(function(r) { return r.id !== commentId }) }
            })
        })
    }

    async function handleDeletePost() {
        if (!window.confirm('Удалить пост?')) return
        await deletePost(id)
        navigate('/')
    }

    if (!post) return <div className="text-center mt-5">Загрузка...</div>

    const photos = post.photos || []
    const currentPhoto = photos[activePhoto]

    return (
        <>
            <div className="row">
                <div className="col-md-8">
                    <h3>{post.title}</h3>
                    <p className="text-muted">
                        <Link to={'/profile/' + post.author_id}>{post.author_username}</Link>
                        {' · '}{new Date(post.created_at).toLocaleString('ru')}
                        {post.category_name && ' · ' + post.category_name}
                    </p>

                    {post.tags && post.tags.length > 0 && (
                        <div className="mb-2">
                            {post.tags.map(function(t) {
                                return (
                                    <span key={t.id} className="badge bg-secondary me-1">#{t.name}</span>
                                )
                            })}
                        </div>
                    )}

                    {photos.length > 0 && (
                        <>
                            <div id="photo-carousel" className="carousel slide mb-2" data-bs-ride="false">
                                <div className="carousel-inner">
                                    {photos.map(function(photo, i) {
                                        return (
                                            <div
                                                key={photo.id}
                                                className={'carousel-item' + (i === activePhoto ? ' active' : '')}
                                                onClick={function() { setLightbox('/uploads/' + photo.image) }}
                                            >
                                                <img
                                                    src={'/uploads/' + photo.image}
                                                    className="d-block w-100"
                                                    style={{ maxHeight: '500px', objectFit: 'contain', background: '#000' }}
                                                    alt={'Фото ' + (i + 1)}
                                                />
                                            </div>
                                        )
                                    })}
                                </div>
                                {photos.length > 1 && (
                                    <>
                                        <button
                                            className="carousel-control-prev"
                                            type="button"
                                            onClick={function() { setActivePhoto(function(p) { return p > 0 ? p - 1 : photos.length - 1 }) }}
                                        >
                                            <span className="carousel-control-prev-icon"></span>
                                        </button>
                                        <button
                                            className="carousel-control-next"
                                            type="button"
                                            onClick={function() { setActivePhoto(function(p) { return p < photos.length - 1 ? p + 1 : 0 }) }}
                                        >
                                            <span className="carousel-control-next-icon"></span>
                                        </button>
                                    </>
                                )}
                            </div>
                            {currentPhoto && (
                                <div className="mb-4 text-end">
                                    <a
                                        href={'/uploads/' + currentPhoto.image}
                                        download
                                        className="btn btn-sm btn-outline-secondary"
                                    >
                                        &#8595; Скачать фото
                                    </a>
                                </div>
                            )}
                        </>
                    )}

                    {post.description && <p>{post.description}</p>}

                    <div className="d-flex align-items-center gap-3 mb-4">
                        {user ? (
                            <button
                                className={'btn ' + (liked ? 'btn-danger' : 'btn-outline-danger')}
                                onClick={handleLike}
                            >
                                &#9829; <span>{likesCount}</span>
                            </button>
                        ) : (
                            <span className="text-muted">&#9829; {likesCount}</span>
                        )}

                        {user && (user.id === post.author_id || user.is_staff) && (
                            <>
                                <Link to={'/post/' + id + '/edit'} className="btn btn-outline-secondary btn-sm">
                                    Редактировать
                                </Link>
                                <button className="btn btn-outline-danger btn-sm" onClick={handleDeletePost}>
                                    Удалить
                                </button>
                            </>
                        )}
                    </div>
                </div>

                <div className="col-md-4">
                    <div className="card mb-3">
                        <div className="card-header">Параметры съёмки</div>
                        <ul className="list-group list-group-flush">
                            {post.camera_model && <li className="list-group-item"><strong>Камера:</strong> {post.camera_model}</li>}
                            {post.iso && <li className="list-group-item"><strong>ISO:</strong> {post.iso}</li>}
                            {post.shutter_speed && <li className="list-group-item"><strong>Выдержка:</strong> {post.shutter_speed}</li>}
                            {post.aperture && <li className="list-group-item"><strong>Диафрагма:</strong> {post.aperture}</li>}
                            {post.focal_length && <li className="list-group-item"><strong>Фокус:</strong> {post.focal_length}</li>}
                            {post.shot_at && <li className="list-group-item"><strong>Дата съёмки:</strong> {new Date(post.shot_at).toLocaleString('ru')}</li>}
                            <li className="list-group-item"><strong>Координаты:</strong> {post.latitude}, {post.longitude}</li>
                        </ul>
                    </div>
                </div>
            </div>

            <hr />
            <h5 className="mb-3">Комментарии ({comments.reduce(function(acc, c) { return acc + 1 + (c.replies ? c.replies.length : 0) }, 0)})</h5>

            {user && (
                <form onSubmit={handleComment} className="mb-4">
                    <div className="mb-2">
                        <textarea
                            className="form-control"
                            rows="2"
                            placeholder="Написать комментарий..."
                            value={commentText}
                            onChange={function(e) { setCommentText(e.target.value) }}
                        />
                    </div>
                    <button type="submit" className="btn btn-dark btn-sm">Отправить</button>
                </form>
            )}

            {comments.map(function(comment) {
                return (
                    <div key={comment.id} className="mb-3 p-3 bg-white rounded border">
                        <div className="d-flex justify-content-between align-items-start">
                            <div>
                                <strong><Link to={'/profile/' + comment.author_id}>{comment.author_username}</Link></strong>
                                <span className="text-muted small ms-2">{new Date(comment.created_at).toLocaleString('ru')}</span>
                            </div>
                            <div className="d-flex gap-2">
                                {user && (
                                    <button
                                        className="btn btn-link btn-sm p-0 text-secondary"
                                        onClick={function() { setReplyTo(replyTo === comment.id ? null : comment.id) }}
                                    >
                                        Ответить
                                    </button>
                                )}
                                {user && (user.id === comment.author_id || user.is_staff) && (
                                    <button
                                        className="btn btn-link btn-sm text-danger p-0"
                                        onClick={function() { handleDeleteComment(comment.id) }}
                                    >
                                        Удалить
                                    </button>
                                )}
                            </div>
                        </div>
                        <p className="mb-2 mt-1">{comment.text}</p>

                        {replyTo === comment.id && user && (
                            <form onSubmit={function(e) { handleReply(e, comment.id) }} className="mt-2">
                                <div className="mb-1">
                                    <textarea
                                        className="form-control form-control-sm"
                                        rows="2"
                                        placeholder={'Ответить ' + comment.author_username + '...'}
                                        value={replyText}
                                        onChange={function(e) { setReplyText(e.target.value) }}
                                    />
                                </div>
                                <button type="submit" className="btn btn-dark btn-sm me-2">Отправить</button>
                                <button type="button" className="btn btn-link btn-sm text-secondary" onClick={function() { setReplyTo(null) }}>Отмена</button>
                            </form>
                        )}

                        {(comment.replies || []).map(function(reply) {
                            return (
                                <div key={reply.id} className="reply-block mt-2">
                                    <div className="d-flex justify-content-between align-items-start">
                                        <div>
                                            <strong><Link to={'/profile/' + reply.author_id}>{reply.author_username}</Link></strong>
                                            <span className="text-muted small ms-2">{new Date(reply.created_at).toLocaleString('ru')}</span>
                                        </div>
                                        {user && (user.id === reply.author_id || user.is_staff) && (
                                            <button
                                                className="btn btn-link btn-sm text-danger p-0"
                                                onClick={function() { handleDeleteComment(reply.id) }}
                                            >
                                                Удалить
                                            </button>
                                        )}
                                    </div>
                                    <p className="mb-0 mt-1">{reply.text}</p>
                                </div>
                            )
                        })}
                    </div>
                )
            })}

            {comments.length === 0 && <p className="text-muted">Комментариев пока нет.</p>}

            {lightbox && (
                <div
                    onClick={function() { setLightbox(null) }}
                    style={{
                        display: 'flex',
                        position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
                        background: 'rgba(0,0,0,0.9)', zIndex: 9999, cursor: 'zoom-out',
                        alignItems: 'center', justifyContent: 'center',
                    }}
                >
                    <img src={lightbox} style={{ maxWidth: '95%', maxHeight: '95%', objectFit: 'contain' }} />
                </div>
            )}
        </>
    )
}
