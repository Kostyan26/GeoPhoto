import json
from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth import login
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from django.http import JsonResponse
from django.views.decorators.http import require_POST
from .forms import RegisterForm, ProfileForm, PostForm
from .models import UserProfile, Post, PostPhoto, Like, Comment, Category


def register(request):
    if request.method == 'POST':
        form = RegisterForm(request.POST)
        if form.is_valid():
            user = form.save()
            UserProfile.objects.create(user=user)
            login(request, user)
            messages.success(request, 'Регистрация прошла успешно!')
            return redirect('index')
    else:
        form = RegisterForm()
    return render(request, 'registration/register.html', {'form': form})


def index(request):
    categories = Category.objects.all()
    return render(request, 'index.html', {'categories': categories})


def markers_json(request):
    from django.db.models import Count

    category_slug = request.GET.get('category')
    author_id = request.GET.get('author')
    min_likes = request.GET.get('min_likes')

    posts = Post.objects.filter(is_deleted=False).select_related('author').annotate(likes_num=Count('likes'))

    if category_slug:
        posts = posts.filter(category__slug=category_slug)

    if author_id:
        posts = posts.filter(author_id=author_id)

    if min_likes:
        posts = posts.filter(likes_num__gte=int(min_likes))

    data = []
    for post in posts:
        cover = post.cover_photo()
        cover_url = cover.image.url if cover else ''
        item = {
            'id': post.id,
            'title': post.title,
            'lat': float(post.latitude),
            'lon': float(post.longitude),
            'cover_url': cover_url,
            'author': post.author.username,
            'likes': post.likes_num,
        }
        data.append(item)

    return JsonResponse(data, safe=False)


@login_required
def create_post(request):
    if request.method == 'POST':
        form = PostForm(request.POST)
        if form.is_valid():
            post = form.save(commit=False)
            post.author = request.user
            post.save()

            photos = request.FILES.getlist('photos')
            for i, photo in enumerate(photos):
                is_cover = (i == 0)
                PostPhoto.objects.create(post=post, image=photo, is_cover=is_cover, order=i)

            messages.success(request, 'Точка добавлена на карту!')
            return redirect('post_detail', post_id=post.id)
    else:
        lat = request.GET.get('lat', '')
        lon = request.GET.get('lon', '')
        form = PostForm(initial={'latitude': lat, 'longitude': lon})

    categories = Category.objects.all()
    return render(request, 'posts/create_post.html', {'form': form, 'categories': categories})


def post_detail(request, post_id):
    post = get_object_or_404(Post, id=post_id, is_deleted=False)
    photos = post.photos.all()
    comments = post.comments.filter(is_deleted=False, parent=None).order_by('created_at')
    likes_count = post.likes_count()
    total_comments = post.comments.filter(is_deleted=False).count()

    user_liked = False
    if request.user.is_authenticated:
        user_liked = Like.objects.filter(user=request.user, post=post).exists()

    return render(request, 'posts/post_detail.html', {
        'post': post,
        'photos': photos,
        'comments': comments,
        'likes_count': likes_count,
        'user_liked': user_liked,
        'total_comments': total_comments,
    })


@login_required
def delete_post(request, post_id):
    post = get_object_or_404(Post, id=post_id)
    if request.user != post.author and not request.user.is_staff:
        messages.error(request, 'Нет прав для удаления.')
        return redirect('post_detail', post_id=post.id)
    post.is_deleted = True
    post.save()
    messages.success(request, 'Пост удалён.')
    return redirect('index')


@require_POST
@login_required
def like_post(request, post_id):
    post = get_object_or_404(Post, id=post_id, is_deleted=False)
    like, created = Like.objects.get_or_create(user=request.user, post=post)
    if not created:
        like.delete()
        liked = False
    else:
        liked = True
    return JsonResponse({'liked': liked, 'count': post.likes_count()})


@require_POST
@login_required
def add_comment(request, post_id):
    post = get_object_or_404(Post, id=post_id, is_deleted=False)
    text = request.POST.get('text', '').strip()
    parent_id = request.POST.get('parent_id')
    if text:
        parent = None
        if parent_id:
            parent = Comment.objects.filter(id=parent_id, post=post).first()
        Comment.objects.create(post=post, author=request.user, text=text, parent=parent)
    return redirect('post_detail', post_id=post.id)


@login_required
def delete_comment(request, comment_id):
    comment = get_object_or_404(Comment, id=comment_id)
    if request.user != comment.author and not request.user.is_staff:
        messages.error(request, 'Нет прав для удаления.')
        return redirect('post_detail', post_id=comment.post_id)
    comment.is_deleted = True
    comment.save()
    return redirect('post_detail', post_id=comment.post_id)


@login_required
def my_profile(request):
    UserProfile.objects.get_or_create(user=request.user)
    posts = request.user.posts.filter(is_deleted=False).order_by('-created_at')
    return render(request, 'profile/my_profile.html', {'posts': posts})


@login_required
def edit_profile(request):
    profile, _ = UserProfile.objects.get_or_create(user=request.user)
    if request.method == 'POST':
        form = ProfileForm(request.POST, request.FILES, instance=profile)
        if form.is_valid():
            form.save()
            messages.success(request, 'Профиль обновлён.')
            return redirect('my_profile')
    else:
        form = ProfileForm(instance=profile)
    return render(request, 'profile/edit_profile.html', {'form': form})


def user_profile(request, user_id):
    from django.contrib.auth.models import User
    author = get_object_or_404(User, id=user_id)
    UserProfile.objects.get_or_create(user=author)
    posts = author.posts.filter(is_deleted=False).order_by('-created_at')
    return render(request, 'profile/user_profile.html', {'author': author, 'posts': posts})
