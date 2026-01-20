window.UserMethods = {
    data(){
        return {
            // 用户名和头像
            username:"",
            avatar:"",
            chooseAvatar:"",
            selectedFile: null, // 存储选中的二进制文件对象
            changeAvatarDialogVisible:false,
            // 修改密码相关
            changePasswordDialogVisible: false,
            passForm: {
                oldPassword: '',
                newPassword: '',
                confirmPassword: ''
            }
        }
    },
    methods:{
        // 用户信息相关
        logOut(){
            // 清除用户信息
            sessionStorage.clear();
            // 跳转
            location.href = this.serverUrl + '/';
        },
        changeAvatar(){
            this.selectedFile = null;   // 重置选择
            this.chooseAvatar = "";     // 清空预览缓存
            this.changeAvatarDialogVisible = true;
        },
        closeAvatarDialog(){
            this.changeAvatarDialogVisible = false;
        },
        triggerSelectFile() {
            this.$refs.avatarInput.click();
        },
        handleChangeAvatar(event) {
            const file = event.target.files[0];
            if (file) {
                this.selectedFile = file; // 保存文件对象
                // 使用 FileReader 实现本地预览
                const reader = new FileReader();
                reader.onload = (e) => {
                    this.chooseAvatar = e.target.result; // Base64 字符串
                };
                reader.readAsDataURL(file);
            }
            // 重置 input 值，保证同一个文件连续选择也能触发 change
            event.target.value = '';
        },
        updateAvatar(){
            if (!this.selectedFile) return;
            // 构建上传数据
            const formData = new FormData();
            formData.append('avatar', this.selectedFile);
            formData.append('username', this.username);
            try {
                axios.post(this.serverUrl + "changeAvatar/", formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                }).then(response=>{
                    if (response.data.code === 200) {
                        this.$message.success("头像修改成功");
                        // 更新当前页面显示的头像
                        this.avatar = this.serverUrl + response.data.new_avatar_path;
                        this.closeAvatarDialog();
                        console.log("avatarurl:",this.avatar);
                        // 同步更新 sessionStorage 里的头像信息
                        sessionStorage.setItem("avatar", response.data.new_avatar_path);
                    } else {
                        this.$message.error(response.data.msg || "修改失败");
                    }
                });
            } catch (error) {
                console.error("上传失败", error);
                this.$message.error("服务器响应错误");
            }
        },
        resetPasswordForm() {
            this.passForm = {
                oldPassword: '',
                newPassword: '',
                confirmPassword: ''
            };
        },

        // 提交修改请求
        submitChangePassword() {
            // 1. 前端基础校验
            if (!this.passForm.oldPassword || !this.passForm.newPassword) {
                this.$message.warning("请填写完整信息");
                return;
            }
            if (this.passForm.newPassword !== this.passForm.confirmPassword) {
                this.$message.error("两次输入的新密码不一致");
                return;
            }
            if (this.passForm.newPassword.length < 6) {
                this.$message.warning("新密码长度不能少于6位");
                return;
            }
            // 2. 构造数据
            const postData = {
                "new_password": this.passForm.newPassword,
                "old_password": this.passForm.oldPassword,
                "username": this.username
            };
            // 3. 发送请求
            axios.post(this.serverUrl + "changePassword/", postData)
            .then(response => {
                let data = response.data;
                if (data.code === 200) {
                    this.$message.success("密码修改成功，请重新登录");
                    this.changePasswordDialogVisible = false;
                    // 修改密码后强制重新登录
                    setTimeout(() => {
                        this.logOut();
                    }, 1500);
                } else {
                    this.$message.error(data.msg || "修改失败");
                }
            }).catch(err => {
                console.error(err);
                this.$message.error("网络请求失败，请检查后端接口");
            });
        }
    },
}