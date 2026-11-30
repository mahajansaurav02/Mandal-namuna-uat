import axios from 'axios'
import store from 'src/store'
import URLS from 'src/URLS'
import Cookies from 'js-cookie'
const api = axios.create({
  baseURL: URLS.BaseURL || '',
})
const SEVARTH_ID = localStorage.getItem('servarthId') || null// default for testing
// 🔥 Automatically attach headers BEFORE every request
api.interceptors.request.use(
  (config) => {
    const state = store.getState()
    const { token, user } = state.auth || {}

    // ---- 1. Authorization token ----
    // Prefer Redux token; fall back to persisted token so a page refresh
    // (before the store rehydrates) doesn't drop the header.
    const authToken =localStorage.getItem('token') || null
console.log(authToken,"checkkk authTokennn")
    if (authToken) {
      config.headers.Authorization = `Bearer ${authToken}`
    }

    // ---- 2. User / DB context headers ----
    // if (user) {
    //   config.headers.servarthId = user.servarthId
    //   config.headers.echHost = user.dbInfo?.echHost
    //   config.headers.echDbName = user.dbInfo?.echDbName
    //   config.headers.echSchemaName = user.dbInfo?.echSchemaName
    //   config.headers.mhrHost = user.dbInfo?.mhrHost
    //   config.headers.mhrDbName = user.dbInfo?.mhrDbName
    //   config.headers.mhrSchemaName = user.dbInfo?.mhrSchemaName
    // }

    // ---- 3. Language ----
    config.headers['Accept-Language'] =
      localStorage.getItem('umi_locale') === 'ma-IN' ? 'mr-IN' : 'en-US'
console.log(config,"checkkk configgg")
    return config
  },
  (error) => Promise.reject(error),
)

export default api