import json

from django.http import JsonResponse, StreamingHttpResponse
from django.shortcuts import render

from dao import UserDao
from service import UserService
from utils import OllamaUtil

""" 用户相关 """
def login(request):
    json_data = request.body
    data = json.loads(json_data)
    username = data.get('username')
    password = data.get('password')
    return JsonResponse(UserService.login(username, password))
def register(request):
    json_data = request.body
    data = json.loads(json_data)
    username = data.get('username')
    password = data.get('password')
    return JsonResponse(UserService.register(username=username, password=password))
def change_password(request):
    json_data = request.body
    data = json.loads(json_data)
    old_password = data.get('old_password')
    new_password = data.get('new_password')
    username = data.get('username')
    return JsonResponse(UserDao.change_password(
        username=username,
        old_password=old_password,
        new_password=new_password,
    ))
def change_avatar(request):
    username = request.POST.get('username')
    file = request.FILES.get('avatar')
    return JsonResponse(UserService.change_avatar(username=username,
                                                  file=file))
""" 导航相关 """
def go_login(request):
    return render(request, 'login.html')
def got_index(request):
    return render(request, 'index.html')
def got_chat(request):
    return render(request, 'chat.html')
def go_python_learn(request):
    return render(request,'pythonLearn.html')


""" 对话相关 """
def chat_no_stream(request):
    # 获取到客户端传过来的参数，假设客户端使用get请求方式，参数的名称为content
    content = request.GET.get('content')
    model = request.GET.get('model')
    conversation_id = request.GET.get('conversation_id')
    messages = OllamaUtil.get_formatted_messages(
        conversation_id=conversation_id,
        current_query=content,
    )
    # 调用非流式对话工具得到结果
    result = UserService.chat_no_stream(
            messages=messages,
            model=model,
        )
    if result:
        # 响应结果
        return JsonResponse({"data":result})
    return JsonResponse({"data":None})
def chat_stream(request):
    # 获取到客户端传过来的参数，假设客户端使用get请求方式，参数的名称为content
    content = request.GET.get('content')
    model = request.GET.get('model')
    conversation_id = request.GET.get('conversation_id')
    messages = OllamaUtil.get_formatted_messages(
        conversation_id=conversation_id,
        current_query=content,
    )
    # 调用流式对话工具
    return StreamingHttpResponse(
        streaming_content=UserService.chat_stream(
            messages=messages,
            model=model,
        ),
        content_type="text/event-stream;charset=utf-8"
    )

def get_model_list(request):
    return JsonResponse(OllamaUtil.get_model_meta())

""" 消息记录相关 """
def new_chat_history(request):
    json_data = request.body
    data = json.loads(json_data)
    question = data.get('question')
    answer = data.get('answer')
    username = data.get('username')
    conversation_id = data.get('conversation_id')
    think = data.get('think','')
    parent_id = data.get('parent_id')
    return JsonResponse(UserService.new_chat_history(
        question=question,
        answer=answer,
        username=username,
        conversation_id=conversation_id,
        parent_id=parent_id,
        think=think,
    ))

def load_history(request):
    username = request.GET.get('username')
    return JsonResponse(UserService.load_history(username))
def delete_chat_history(request):
    id = request.GET.get('id')
    return JsonResponse(UserService.delete_chat_history(id))
def get_chat_detail(request):
    parent_id = request.GET.get('parent_id')
    return JsonResponse(UserService.get_chat_detail(parent_id))

if __name__ == '__main__':
    chat_stream()
