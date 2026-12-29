import React, { useEffect, useState } from 'react'
import LanguageSelector from '../../../components/language-selector'
import { Trans, useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import Background from 'src/assets/images/Maharashtra_Divisions_Eng.png'
import ToasterMessage from 'src/components/ToasterMessage'
import ErrorSuccessToast from 'src/components/ErrorSuccessToast'
import { AES, enc } from 'crypto-js'
import RemoveRedEyeOutlinedIcon from '@mui/icons-material/RemoveRedEyeOutlined'
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined'
import axios from 'axios'
import URLS from 'src/URLS'
import './login.css'
import Cookies from 'js-cookie'
import {
  CButton,
  CCard,
  CCardBody,
  CCardGroup,
  CCol,
  CContainer,
  CForm,
  CFormInput,
  CInputGroup,
  CInputGroupText,
  CRow,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilLockLocked, cilUser, cilClosedCaptioning } from '@coreui/icons'
import { LoadCanvasTemplate, loadCaptchaEnginge, validateCaptcha } from 'react-simple-captcha'
import { useDispatch, useSelector } from 'react-redux'
import { selectState, addHomepageDetails } from '../../../slices/HomepageSlice'
import { Button } from '@mui/material'
import { Toast } from 'src/views/ui/Toast'

const Login = () => {
  const { t } = useTranslation('login')

  const homepageState = useSelector(selectState)
  const dispatch = useDispatch()
  const navigate = useNavigate()

  let logoutTimer
  let toastTimerL
  let initialToken

  const [loginValue, setLoginValue] = useState({
    userName: '',
    password: '',
    captcha: '',
  })
  const [showToast, setShowToast] = useState(false)
  const [toastMsg, setToastMsg] = useState('')
  const [validated, setValidated] = useState(false)
  const [userErr, setUserErr] = useState(false)
  const [pwdError, setPwdError] = useState(false)
  const [loginstatus, setLoginstatus] = useState(false)
  const [warnpassword, setwarnpassword] = useState(false)
  const [eye, seteye] = useState(true)
  const [password, setpassword] = useState('password')
  const [type, settype] = useState(false)
  const [toastTimer, setToastTimer] = useState(false)
  const [passwordType, setPasswordType] = useState('password')

  // ---------------------------------------------------------------------------
  // Helper: persist all API user data to localStorage AND redux in one place
  // ---------------------------------------------------------------------------
  const persistUserData = (data) => {
    // ---- 1. localStorage ----
    localStorage.setItem('challanHeads', JSON.stringify(data?.challanHeads))
    localStorage.setItem('servarthId', data?.servarthId)
    localStorage.setItem('fullName', data?.fullName || '')
    localStorage.setItem('districtCode', data?.districtCode)
    localStorage.setItem('districtName', data?.districtName)
    localStorage.setItem('talukaCode', data?.talukaCode)
    localStorage.setItem('talukaName', data?.talukaName)
    localStorage.setItem('marathiName', data?.marathiName)
    localStorage.setItem('desg', data?.desg)
    localStorage.setItem('echDbName', data?.echDbName)
    localStorage.setItem('echSchemaName', data?.echSchemaName)
    localStorage.setItem('mhrDbName', data?.mhrDbName)
    localStorage.setItem('mhrSchemaName', data?.mhrSchemaName)
    localStorage.setItem('echHost', data?.echHost)
    localStorage.setItem('mhrHost', data?.mhrHost)
    localStorage.setItem('revenueYear', JSON.stringify(data?.revenueYear))
    localStorage.setItem('talukaLst', JSON.stringify(data?.talukaLst))
    localStorage.setItem('roles', data?.roles)
    localStorage.setItem('niranks', data?.niranks)
    localStorage.setItem('villageData', JSON.stringify(data?.villages))
    if(data?.challanHeads && data?.challanHeads.length > 0){
      localStorage.setItem('divisionCode', data?.challanHeads[0]?.divisionCode || '')
    }else if(data?.divisionLst && data?.divisionLst.length > 0){
      localStorage.setItem('divisionCode', data?.divisionLst[0]?.divisionCode || '')
    }
    if(data?.roles=="ROLE_DDC"){
      localStorage.setItem('divisionCode', data?.divisionLst[0]?.divisionCode || '')
    }

    

    // ---- 2. Redux ----
    dispatch(
      addHomepageDetails({
        ...homepageState,
        servarthId: data?.servarthId,
        fullName: data?.fullName,
        districtCode: data?.districtCode,
        districtName: data?.districtName,
        talukaCode: data?.talukaCode,
        talukaName: data?.talukaName,
        marathiName: data?.marathiName,
        desg: data?.desg,
        echDbName: data?.echDbName,
        echSchemaName: data?.echSchemaName,
        mhrDbName: data?.mhrDbName,
        mhrSchemaName: data?.mhrSchemaName,
        echHost: data?.echHost,
        mhrHost: data?.mhrHost,
        revenueYear1: data?.revenueYear,
        revenueYear: data?.revenueYear,
        challanHeads: data?.challanHeads,
        roles: data?.roles,
        niranks: data?.niranks,
        villageData: data?.villages,
      }),
    )
  }

  // ---------------------------------------------------------------------------
  // Token helpers
  // ---------------------------------------------------------------------------
  const calculateRemainingTime = (expiryDate) => {
    const currentTime = new Date().getTime()
    const adjExpirationTime = new Date(expiryDate).getTime()
    const remainingDuration = adjExpirationTime - currentTime
    return 300000000
  }

  const retrieveStoredToken = () => {
    const storedToken = localStorage.getItem('token')
    const storedExpirationDate = localStorage.getItem('expiryDate')
    const remainingTime = calculateRemainingTime(+storedExpirationDate)
    if (new Date().getTime() + remainingTime <= 30000) {
      return null
    }
    return {
      token: storedToken,
      duration: remainingTime,
    }
  }

  const [token, setToken] = useState(initialToken)
  const tokenData = retrieveStoredToken()

  if (tokenData) {
    initialToken = tokenData.token
  }

  useEffect(() => {
    if (tokenData) {
      logoutTimer = setTimeout(logout, tokenData.duration)
    }
  }, [tokenData])

  const logout = () => {
    setToken('')
    setToastTimer(false)
    localStorage.clear()
    localStorage.removeItem('token')
    localStorage.removeItem('expiryDate')
  }

  const toastTimerF = () => {
    setToastTimer(true)
  }

  const authLogin = (tokenAfterLogin, expiryDate) => {
    setToastTimer(false)
    setToken(tokenAfterLogin)
    localStorage.setItem('token', tokenAfterLogin)
    const remainingTime = calculateRemainingTime(expiryDate)
    Cookies.set('accessToken', token, { expires: 1 });

    logoutTimer = setTimeout(logout, remainingTime)
    toastTimerL = setTimeout(toastTimerF, 20000)

    sessionStorage.setItem('token', tokenAfterLogin)
    sessionStorage.setItem('expiryDate', expiryDate)
  }

  // ---------------------------------------------------------------------------
  // Handlers
  // ---------------------------------------------------------------------------
  const handleChange = (e) => {
    const { name, value } = e.target
    setLoginValue({ ...loginValue, [name]: value })
  }

  const handleSubmit = async () => {
    const key = 'wXhN%8T@hS$Z@Q'
    const CryptoJS = require('crypto-js')
    const passwordValue = document.getElementById('userPassword').value
    const encrypted = CryptoJS.AES.encrypt(passwordValue, key)

    const article = {
      servarthId: loginValue.userName,
      password: encrypted.toString(),
    }

    await axios
      .post(`${URLS.AuthURL}/authenticateUserByUsernameAndPassword`, article)
      .then((res) => {
        const testStatus = res.status

        if (testStatus === 200 && validateCaptcha(loginValue.captcha) === true) {
          // Persist ALL user data to localStorage + Redux in one call
          persistUserData(res?.data)

          // Auth token
          authLogin(res.data.accessToken, 3600000)

          navigate('/dashboard')
          setLoginstatus(true)
        } else {
          setShowToast(true)
          setToastMsg('Captcha does not match.')
          setLoginValue({ ...loginValue, captcha: '' })
        }
      })
      .catch((err) => {
        console.log(err)
        if (err.status == 'FAILURE') {
          setToastMsg('Bad credentials')
        }
      })
  }

  const togglePassword = () => {
    setPasswordType((prev) => (prev === 'password' ? 'text' : 'password'))
  }

  useEffect(() => {
    loadCaptchaEnginge(6, 'skyblue')
  }, [validated])

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------
  return (
    <>
      <Toast />
      <CRow className="loginscreen">
        <CCol md={8} xs={12}>
          <div
            className="bg-light min-vh-100 d-flex flex-row align-items-center justify-content-end"
            style={{
              backgroundImage: `url(${Background})`,
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'center',
              backgroundSize: '66vw 100vh',
            }}
          ></div>
        </CCol>

        {showToast && <ToasterMessage message={toastMsg} color="warning" />}
        {loginstatus && <ErrorSuccessToast message="Successfully logged in." color="primary" />}

        <CCol md={4} xs={12}>
          <LanguageSelector />
          <CCardGroup>
            <CCard className="p-4">
              <CCardBody>
                <CForm
                  className="row g-3 needs-validation"
                  noValidate
                  validated={validated}
                >
                  <h2>{t('title')}</h2>
                  <p className="text-medium-emphasis">{t('signInTitle')}</p>

                  <CInputGroup className="mb-3">
                    <CInputGroupText>
                      <CIcon icon={cilUser} />
                    </CInputGroupText>
                    <CFormInput
                      id="userId"
                      placeholder={t('UsernamePlaceholder')}
                      autoComplete="username"
                      name="userName"
                      className={` ${warnpassword ? 'warning' : ''} ${type ? 'type_password' : ''}`}
                      value={loginValue.userName}
                      onChange={handleChange}
                      feedbackInvalid="Please provide a user name."
                      required
                    />
                  </CInputGroup>
                  {userErr && <span color="red"> Your user name is invalid </span>}

                  <CInputGroup className="mb-4">
                    <CInputGroupText>
                      <CIcon icon={cilLockLocked} />
                    </CInputGroupText>
                    <CFormInput
                      type={passwordType}
                      id="userPassword"
                      placeholder={t('PasswordPlaceholder')}
                      autoComplete="current-password"
                      name="password"
                      value={loginValue.password}
                      onChange={handleChange}
                      feedbackInvalid="Please provide a password."
                      required
                    />
                    <Button variant="outlined" style={{ borderLeft: '0' }} onClick={togglePassword}>
                      {passwordType === 'password' ? (
                        <VisibilityOffOutlinedIcon color="#87CEEB" />
                      ) : (
                        <RemoveRedEyeOutlinedIcon color="#87CEEB" />
                      )}
                    </Button>
                  </CInputGroup>

                  <CInputGroup className="mb-4">
                    <LoadCanvasTemplate />
                  </CInputGroup>

                  <CInputGroup className="mb-4">
                    <CInputGroupText>
                      <CIcon icon={cilClosedCaptioning} />
                    </CInputGroupText>
                    <CFormInput
                      type="text"
                      id="userCaptcha"
                      placeholder={t('CaptchaPlaceholder')}
                      name="captcha"
                      value={loginValue.captcha}
                      onChange={handleChange}
                      required
                    />
                  </CInputGroup>

                  <div className="d-grid gap-2 col-12 mx-auto">
                    <CButton color="primary" className="px-4" onClick={handleSubmit}>
                      {t('login')}
                    </CButton>
                  </div>
                </CForm>
              </CCardBody>
            </CCard>
          </CCardGroup>
        </CCol>
      </CRow>
    </>
  )
}

export default Login