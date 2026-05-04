from django.contrib.auth import logout
from django.shortcuts import redirect
from django.contrib import messages


class BanCheckMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if request.user.is_authenticated and not request.path.startswith('/accounts/logout/'):
            try:
                if request.user.profile.is_banned:
                    logout(request)
                    messages.error(request, 'Ваш аккаунт заблокирован.')
                    return redirect('/accounts/login/')
            except Exception:
                pass
        return self.get_response(request)
