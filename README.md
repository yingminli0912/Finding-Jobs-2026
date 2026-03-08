# JobTracker · 李颖敏求职管理中心

手机 + 电脑数据云端同步，支持添加到手机主屏幕。

---

## 部署步骤

### 第一步：建 Supabase 数据库

1. 打开 https://supabase.com，用 GitHub 登录
2. New Project → Region 选 **Northeast Asia (Tokyo)**
3. 进入项目后，点左侧 **SQL Editor**，运行：

```sql
create table user_data (
  key text primary key,
  value text not null,
  updated_at timestamptz default now()
);
alter table user_data disable row level security;
```

4. 点左侧 **Project Settings → API**，记录：
   - **Project URL**（https://xxxx.supabase.co）
   - **anon public key**（eyJ... 开头）

---

### 第二步：上传到 GitHub

1. 打开 https://github.com，登录
2. 右上角 **+** → **New repository**
3. 名称填 `job-tracker`，选 Private，点 Create
4. 进入新仓库，点 **uploading an existing file**
5. 把整个 `job-tracker` 文件夹里的所有文件拖进去（不要拖文件夹本身，要拖里面的内容）
6. 点 **Commit changes**

---

### 第三步：部署到 Vercel

1. 打开 https://vercel.com，用 GitHub 登录
2. **Add New → Project**，找到 `job-tracker` 仓库，点 **Import**
3. 展开 **Environment Variables**，添加两条：
   ```
   VITE_SUPABASE_URL       = （你的 Project URL）
   VITE_SUPABASE_ANON_KEY  = （你的 anon key）
   ```
4. 点 **Deploy**，约1分钟完成
5. 得到网址，如 `https://job-tracker-xxx.vercel.app`

---

### 第四步：手机添加到桌面

**iPhone（Safari）：**
1. 用 Safari 打开网址（必须是 Safari，Chrome 不支持）
2. 底部点分享按钮 → **添加到主屏幕**
3. 名称改为「求职追踪」，点添加

**Android（Chrome）：**
1. 用 Chrome 打开网址
2. 右上角菜单 → **添加到主屏幕**

添加后桌面出现图标，打开是全屏 App 体验。

---

## 数据同步说明

| 状态 | 含义 |
|------|------|
| 右上角 🟢 云端已同步 | Supabase 正常，多端实时同步 |
| 右上角 ⚪ 本地存储 | 未配置 Supabase，仅本机保存 |
| 右上角 🔴 同步失败 | 网络问题，数据暂存本地 |

