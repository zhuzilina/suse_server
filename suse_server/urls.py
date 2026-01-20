"""suse_server URL Configuration

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/3.2/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""

from django.contrib import admin

# 导入 path 函数
# 这是 Django 用于定义路由的核心函数，负责将 URL 路径映射到视图函数
from django.urls import path

# 导入自定义的业务逻辑控制器
# 这里是从项目中的 controller.py 文件里导入 TestController 类
from controller import TestController, UserController

# 定义路由映射表：urlpatterns 变量名是固定的，Django 会自动寻找它
urlpatterns = [
    path('admin/', admin.site.urls),
    # 映射测试接口地址
    # 第一个参数 'hello/'：匹配浏览器输入的 URL 路径 (例如 http://127.0.0.1:8000/hello/)
    # 第二个参数 TestController.send_hell：指定由哪个函数来处理这个请求
    # 这里引用的是函数对象，所以结尾不需要加括号 ()
    path('hello/', TestController.send_hello),
    path('stream/', TestController.send_stream),
    path('goTwo/', TestController.go_two),
    path('goLogin/', UserController.go_login),
    path('login/', UserController.login),
    path('register/', UserController.register),
    path('changePassword/', UserController.change_password),
    path('', UserController.got_index),
    path("goIndex/", UserController.got_index),
    path('goChat/', UserController.got_chat),
    path('goPythonLearn/',UserController.go_python_learn),
    path('chatNoStream/', UserController.chat_no_stream),
    path('chatStream/', UserController.chat_stream),
    path('newChatHistory/', UserController.new_chat_history),
    path('loadHistory/', UserController.load_history),
    path('deleteChatHistory/', UserController.delete_chat_history),
    path('changeAvatar/', UserController.change_avatar),
    path('getChatDetail/', UserController.get_chat_detail),
    path('getModelList/', UserController.get_model_list),
]

