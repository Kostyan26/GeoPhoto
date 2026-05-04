from django import forms
from django.contrib.auth.forms import UserCreationForm
from django.contrib.auth.models import User
from .models import UserProfile, Post


class RegisterForm(UserCreationForm):
    email = forms.EmailField(required=True)

    class Meta:
        model = User
        fields = ['username', 'email', 'password1', 'password2']

    def save(self, commit=True):
        user = super().save(commit=False)
        user.email = self.cleaned_data['email']
        if commit:
            user.save()
        return user


class ProfileForm(forms.ModelForm):
    class Meta:
        model = UserProfile
        fields = ['avatar', 'bio']
        labels = {
            'avatar': 'Аватар',
            'bio': 'Описание профиля',
        }
        widgets = {
            'bio': forms.Textarea(attrs={'rows': 3, 'class': 'form-control', 'placeholder': 'Расскажите о себе...'}),
            'avatar': forms.ClearableFileInput(attrs={'class': 'form-control'}),
        }


class PostForm(forms.ModelForm):
    class Meta:
        model = Post
        fields = [
            'title', 'description', 'category',
            'latitude', 'longitude',
            'camera_model', 'iso', 'shutter_speed',
            'aperture', 'focal_length', 'shot_at',
        ]
        widgets = {
            'description': forms.Textarea(attrs={'rows': 3}),
            'shot_at': forms.DateTimeInput(attrs={'type': 'datetime-local'}),
            'latitude': forms.HiddenInput(),
            'longitude': forms.HiddenInput(),
        }
