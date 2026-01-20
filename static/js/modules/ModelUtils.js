window.ModelUtils = {
    data(){
        return{
            // 模型
            models: [],          // 存储接口返回的模型列表
            currentModel: '',    // 当前选中的模型 code
        }
    },
    methods:{
        // 模型切换相关
        async fetchModels() {
            try {
                const response = await axios.get(this.serverUrl + 'getModelList/');
                if (response.data.code === 200) {
                    // 使用 map 处理数据
                    this.models = response.data.data.map(item => {
                        return {
                            ...item,
                            // 拼接基地址
                            fullIcon: this.serverUrl + item.icon
                        };
                    });
                    // 默认选中第一个
                    if (this.models.length > 0) {
                        this.currentModel = this.models[0].code;
                    }
                }
            } catch (error) {
                console.error("获取模型失败", error);
            }
        },
        // 获取选中的模型的图标
        getSelectedIcon() {
            const model = this.models.find(m => m.code === this.currentModel);
            // 这里也返回 fullIcon
            return model ? model.fullIcon : '';
        },
    }
}