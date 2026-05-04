from django.contrib import admin
from .models import UserProfile, Category, Post, PostPhoto, Like, Comment

admin.site.register(UserProfile)
admin.site.register(Category)
admin.site.register(Post)
admin.site.register(PostPhoto)
admin.site.register(Like)
admin.site.register(Comment)
