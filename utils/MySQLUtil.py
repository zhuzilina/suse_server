# 的导入pymysql库
import pymysql
# 建立连接
def get_connection():
    # 获取连接对象
    return pymysql.connect(
        host='localhost',   # 数据库所在的ip地址
        port=3306,  # 数据库的端口号
        user='root',    # 数据库的用户名
        password='qwer1234', # 数据库的用户密码
        db='suse_chat', # 数据库名
        charset='utf8mb4'   # 数据库字符集
    )
# 关闭连接
def close_connection(cursor, connection):
    # cursor游标对象 connection 连接对象
    cursor.close()
    connection.close()