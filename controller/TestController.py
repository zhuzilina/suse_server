import time
from django.shortcuts import render
# 导入模块
# JsonResponse 是 HttpResponse 的子类，专门用于将 Python 字典等数据转换为 JSON 格式
# 它会自动设置 Content-Type 为 application/json
from django.http.response import JsonResponse, StreamingHttpResponse


# 定义视图函数
# 在 Django 中，视图函数必须至少接收一个参数，通常命名为 'request'
# 'request' 对象包含了所有来自客户端的 HTTP 请求信息（如 URL 参数、POST 数据、Header 等）
def send_hello(request):
    # 业务逻辑处理
    # 这里定义了一个简单的 Python 字典
    data = {'hello': 'world'}
    # 返回响应
    # JsonResponse 会把data字典转化为json格式的数据：
    """
    {
        "hello": "world"
    }
    """
    return JsonResponse(data)


# 定义一个“生成器函数”
# 这是流式响应的核心。普通的函数用 return，而流式响应必须使用 yield。
def generate_data():
    """
    这个生成器模拟了一个耗时的数据产生过程。
    在实际场景中，这可能是：
    - 读取一个巨大的 CSV 文件
    - 调用外部 API 并分批获取结果
    - 实时生成日志或监控数据
    """
    for i in range(100):
        # yield 会暂停函数执行，将当前值返回给调用者，并保留函数状态
        # 下次调用时，从 yield 之后的位置继续运行
        yield f"Data chunk {i}\n"

        # 模拟每产生一个数据块需要 0.2 秒的延迟
        # 如果不使用流式响应，用户必须等待 20 秒才能看到结果
        # 使用流式响应，用户每 0.2 秒就能看到一行新数据
        time.sleep(0.2)
# 定义视图函数
def send_stream(request):
    """
    处理请求并返回 StreamingHttpResponse
    """
    # 实例化 StreamingHttpResponse 需要两个关键参数：
    # - streaming_content: 一个可迭代对象（这里是我们定义的生成器实例）
    # - content_type: 告诉浏览器数据的格式。这里使用纯文本。
    response = StreamingHttpResponse(
        generate_data(),
        content_type="text/plain"
    )
    return response

def go_two(request):
    # render() 是 Django 提供的一个快捷函数
    # 它的底层逻辑是：加载模板 -> 填充数据 -> 返回一个 HttpResponse 对象
    return render(
        request=request,  # 必须传入请求对象
        template_name="two.html"  # 模板文件的名称
    )