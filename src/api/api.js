import axios from 'axios'
import store from 'src/store'
import URLS from 'src/URLS'

const api = axios.create({
  baseURL: URLS.BaseURL || '',
})

api.interceptors.request.use(
  (config) => {
    // Prefer localStorage (survives refresh), fall back to Redux
    const state = store.getState()
    const { token: reduxToken } = state.auth || {}

    const authToken = localStorage.getItem('token') || reduxToken || null
    const servarthId = localStorage.getItem('servarthId') || null
    const echDbName = localStorage.getItem('echDbName') || null
    const echHost = localStorage.getItem('echHost') || null
    const echSchemaName = localStorage.getItem('echSchemaName') || null
    const mhrDbName = localStorage.getItem('mhrDbName') || null
    const mhrHost = localStorage.getItem('mhrHost') || null
    const mhrSchemaName = localStorage.getItem('mhrSchemaName') || null

    console.log('authToken =>', authToken)

    if (authToken) {
      config.headers.Authorization = `Bearer ${authToken}`
    }

    // ✅ Attach DB context headers whenever they exist — NOT gated on `user`
    if (servarthId) config.headers.servarthId = servarthId
    if (echHost) config.headers.echHost = echHost
    if (echDbName) config.headers.echDbName = echDbName
    if (echSchemaName) config.headers.echSchemaName = echSchemaName
    if (mhrHost) config.headers.mhrHost = mhrHost
    if (mhrDbName) config.headers.mhrDbName = mhrDbName
    if (mhrSchemaName) config.headers.mhrSchemaName = mhrSchemaName

    config.headers['Accept-Language'] =
      localStorage.getItem('umi_locale') === 'ma-IN' ? 'mr-IN' : 'en-US'

    console.log('final config headers =>', config.headers)
    return config
  },
  (error) => Promise.reject(error),
)

export default api