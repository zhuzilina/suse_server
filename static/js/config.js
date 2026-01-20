window.GLOBAL_CONFIG = {
    // 定义全局变量
    serverUrl: 'http://10.42.0.1:8000/',
    learningOutline:[
                    {
                        label: "第一阶段：夯实基础",
                        children: [
                            { label: "环境搭建", detail: "Python 环境安装与配置" },
                            { label: "基础语法", detail: "变量命名规范与基本数据类型" },
                            { label: "运算符", detail: "算术、比较与逻辑运算" },
                            { label: "控制流", detail: "if-elif-else 条件判断与循环控制" },
                            { label: "常用内置函数", detail: "print, input, len, range 等用法" }
                        ]
                    },
                    {
                        label: "第二阶段：数据结构与函数",
                        children: [
                            { label: "四大金刚（容器）", detail: "List, Tuple, Dictionary, Set 的增删改查" },
                            { label: "函数核心", detail: "参数传递(*args, **kwargs)、作用域与 Lambda" },
                            { label: "模块化", detail: "import 机制与自定义模块调用" }
                        ]
                    },
                    {
                        label: "第三阶段：面向对象与特性",
                        children: [
                            { label: "面向对象编程 (OOP)", detail: "类与对象、封装继承多态、__init__ 构造方法" },
                            { label: "异常处理", detail: "try-except-finally 增强代码健壮性" },
                            { label: "文件操作", detail: "with open() 读写文件（TXT/JSON/CSV）" },
                            { label: "Pythonic 进阶", detail: "列表推导式、生成器与装饰器" }
                        ]
                    },
                    {
                        label: "第四阶段：数据处理（Pandas & NumPy）",
                        children: [
                            { label: "NumPy 核心", detail: "数组创建(np.array)、维度变换、广播机制与数值计算" },
                            { label: "Pandas 基础", detail: "Series与DataFrame创建、索引与列操作" },
                            { label: "数据清洗", detail: "缺失值处理(dropna/fillna)、重复值去重、数据类型转换" },
                            { label: "数据运算", detail: "分组聚合(groupby)、合并拼接(merge/concat)、透视表(pivot_table)" },
                            { label: "数据读写", detail: "读写Excel/CSV/JSON文件（read_csv/to_csv等）" }
                        ]
                    },
                    {
                        label: "第五阶段：Python绘图（Matplotlib）",
                        children: [
                            { label: "基础绘图", detail: "折线图/柱状图/散点图/直方图绘制流程" },
                            { label: "图表美化", detail: "标题、坐标轴、图例、颜色与样式自定义" },
                            { label: "子图与布局", detail: "subplot/subplots 多子图排版与布局调整" },
                            { label: "进阶绘图", detail: "饼图、箱线图、热力图绘制及图片保存(savefig)" }
                        ]
                    },
                    {
                        label: "第六阶段：机器学习（Scikit-learn）",
                        children: [
                            { label: "数据预处理", detail: "特征缩放(StandardScaler/MinMaxScaler)、特征编码(OneHotEncoder)" },
                            { label: "数据集拆分", detail: "train_test_split 划分训练集与测试集" },
                            { label: "经典算法", detail: "线性回归、逻辑回归、决策树、随机森林、KNN 实现" },
                            { label: "模型评估", detail: "准确率、精确率、召回率、F1分数、混淆矩阵、ROC/AUC" },
                            { label: "模型调优", detail: "网格搜索(GridSearchCV)、交叉验证提升模型性能" }
                        ]
                    }
                ]
};