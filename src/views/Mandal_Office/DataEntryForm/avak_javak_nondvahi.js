import React, { useState, useRef } from 'react'
import { Toast } from 'primereact/toast'
import '../../../scss/toast.scss'
import '../../../layout/DataEntryForm.css'
import api from 'src/api/api'
// ─── Adjust this import path to your actual auth/user context ───
// import { useAuth } from '../../../context/AuthContext'

const API_URL = 'http://115.124.110.193:8091/echawdi/api/inwardOutward/save'
const SEVARTH_ID = localStorage.getItem('servarthId') || null// default for testing
const EMPTY_FORM = {
  inwardName: '',
  letterSeqNo: '',
  letterSeqDate: '',
  actionTaken: '',
  outwardName: '',
  issueDate: '',
  recordedNo: '',
  remark: '',
}

const AvakJavakForm = () => {
  const toast = useRef(null)
  const [allFormVal, setAllFormVal] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  // ─── TODO: replace these with values from your auth / user context ───
  // const { user } = useAuth()
  const userContext = {
    ccode: '123456789',
    districtCode: '4',
    talukaCode: '7',
    sevarthId: 'REVARPM8282',
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setAllFormVal((prev) => ({ ...prev, [name]: value }))
  }

  const handlerReset = () => setAllFormVal(EMPTY_FORM)

  // ─── Validation ───
  const validateForm = () => {
    const errors = []

    if (!allFormVal.inwardName.trim()) {
      errors.push('पत्रव्यवहार कोणाकडुन मिळाला (receivedBy) आवश्यक आहे.')
    }
    if (!allFormVal.letterSeqNo.trim()) {
      errors.push('पत्रव्यवहाराचा क्रमांक (letterNumber) आवश्यक आहे.')
    }
    if (!allFormVal.letterSeqDate) {
      errors.push('पत्रव्यवहाराचा दिनांक (letterReceivedDate) आवश्यक आहे.')
    }
    if (!allFormVal.actionTaken.trim()) {
      errors.push('विषय व कार्यवाही (actionRemarks) आवश्यक आहे.')
    }
    if (allFormVal.recordedNo && isNaN(Number(allFormVal.recordedNo))) {
      errors.push('अभिलिखित क्रमांक अंकीय (numeric) असावा.')
    }
    return errors
  }

  // ─── Build API payload from form values ───
  const buildPayload = () => ({
    ccode: userContext.ccode,
    districtCode: userContext.districtCode,
    talukaCode: userContext.talukaCode,
    sevarthId: SEVARTH_ID,
    receivedBy: allFormVal.inwardName.trim(),
    letterNumber: allFormVal.letterSeqNo.trim(),
    letterReceivedDate: allFormVal.letterSeqDate || null,
    deliveredPersonName: allFormVal.outwardName.trim() || null,
    actionRemarks: allFormVal.actionTaken.trim(),
    deliveredDate: allFormVal.issueDate || null,
    recordSequenceNumber: allFormVal.recordedNo
      ? Number(allFormVal.recordedNo)
      : null,
    activeFlag: true,
    remark: allFormVal.remark.trim() || null,
  })

  // ─── Save ───
  const handleSave = async (e) => {
    e.preventDefault()

    if (saving) return

    const errors = validateForm()
    if (errors.length > 0) {
      toast.current.show({
        severity: 'error',
        summary: 'त्रुटी',
        detail: errors[0],
        life: 4000,
      })
      return
    }

    const payload = buildPayload()
    console.log('Avak Javak Payload:->', payload)

    setSaving(true)
    try {
      const response = await api.post(API_URL,payload, {
        // method: 'POST',
        // headers: {
        //   'Content-Type': 'application/json',
        //   // Add auth header if your API needs it, e.g.:
        //   // Authorization: `Bearer ${'eyJhbGciOiJIUzUxMiJ9.eyJzdWIiOiJSRVZTQkFNODYwMSIsImlhdCI6MTc5NDgyMzAwNiwiZXhwIjoxNzk0ODQxMDA2fQ.ZQRdeVWZ3gUA4_hxeFBBDma3adaI9lTXA8H0kU6xa7U6ALmCUoAFfLEN8DHGn2Srhn9tO5laIDSnwlUGH9rviQ'}`,  
        //       Authorization: `Bearer ${'eyJhbGciOiJIUzUxMiJ9.eyJzdWIiOiJSRVZTQkFNODYwMSIsImlhdCI6MTc5NDkwMDE4OCwiZXhwIjoxNzk0OTE4MTg4fQ.9I-QRinfzYeNVUv3wBF94S-AuHfUcIApy8-CtjOdghNW9Rl9-uRai_jw6p2sNPZkx94nghAD4krS0YQXpnY67g'}`,  

        // },
      
      })

      if (!response.ok) {
        // Try to read server error message
        let serverMsg = `HTTP ${response.status}`
        try {
          const errJson = await response.json()
          serverMsg = errJson.message || errJson.error || serverMsg
        } catch {
          /* ignore non-JSON body */
        }
        throw new Error(serverMsg)
      }

      // Handle empty / 204 responses safely
      const text = await response.text()
      const data = text ? JSON.parse(text) : {}

      console.log('Save success:->', data)

      toast.current.show({
        severity: 'success',
        summary: '✅ यशस्वी!',
        detail: data.message || 'नोंद यशस्वीपणे जतन झाली.',
        life: 3000,
      })

      handlerReset()
    } catch (err) {
      console.error('Save error:->', err)
      toast.current.show({
        severity: 'error',
        summary: 'त्रुटी',
        detail:
          err.message || 'नोंद जतन करताना त्रुटी आली. कृपया पुन्हा प्रयत्न करा.',
        life: 5000,
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="df-container">
      <Toast ref={toast} position="top-center" />

      <div className="df-form-container">
        <div className="df-page-header">
          <h1 className="df-page-title">आवक जावक नोंदवही (Data Entry)</h1>
        </div>

        <div className="df-form-section">
          <form onSubmit={handleSave} noValidate>
            <div className="df-form-grid">
              {/* Row 1 */}
              <div className="df-form-group">
                <label className="df-form-label">
                  पत्रव्यवहार कोणाकडुन मिळाला <span className="df-required">*</span>
                </label>
                <input
                  type="text"
                  className="df-input"
                  name="inwardName"
                  placeholder="नाव प्रविष्ट करा"
                  value={allFormVal.inwardName}
                  onChange={handleChange}
                  disabled={saving}
                />
              </div>

              <div className="df-form-group">
                <label className="df-form-label">
                  पत्रव्यवहाराचा क्रमांक <span className="df-required">*</span>
                </label>
                <input
                  type="text"
                  className="df-input"
                  name="letterSeqNo"
                  placeholder="क्रमांक प्रविष्ट करा"
                  value={allFormVal.letterSeqNo}
                  onChange={handleChange}
                  disabled={saving}
                />
              </div>

              {/* Row 2 */}
              <div className="df-form-group">
                <label className="df-form-label">
                  पत्रव्यवहाराचा दिनांक <span className="df-required">*</span>
                </label>
                <input
                  type="date"
                  className="df-input"
                  name="letterSeqDate"
                  value={allFormVal.letterSeqDate}
                  onChange={handleChange}
                  disabled={saving}
                />
              </div>

              <div className="df-form-group">
                <label className="df-form-label">
                  पत्रव्यवहार कोणाकडे निर्गमित केला
                </label>
                <input
                  type="text"
                  className="df-input"
                  name="outwardName"
                  placeholder="नाव प्रविष्ट करा"
                  value={allFormVal.outwardName}
                  onChange={handleChange}
                  disabled={saving}
                />
              </div>

              {/* Row 3 - Full Width */}
              <div className="df-form-group df-form-grid-full">
                <label className="df-form-label">
                  थोडक्यात विषय व करावयाची कार्यवाही{' '}
                  <span className="df-required">*</span>
                </label>
                <input
                  type="text"
                  className="df-input"
                  name="actionTaken"
                  placeholder="विषय व कार्यवाही प्रविष्ट करा"
                  value={allFormVal.actionTaken}
                  onChange={handleChange}
                  disabled={saving}
                />
              </div>

              {/* Row 4 */}
              <div className="df-form-group">
                <label className="df-form-label">निर्गमित केल्याचा दिनांक</label>
                <input
                  type="date"
                  className="df-input"
                  name="issueDate"
                  value={allFormVal.issueDate}
                  onChange={handleChange}
                  disabled={saving}
                />
              </div>

              <div className="df-form-group">
                <label className="df-form-label">
                  अ, ब, क, ड सूचीत अभिलिखित केल्याचा क्रमांक
                </label>
                <input
                  type="number"
                  min="0"
                  className="df-input"
                  name="recordedNo"
                  placeholder="अभिलिखित क्रमांक"
                  value={allFormVal.recordedNo}
                  onChange={handleChange}
                  disabled={saving}
                />
              </div>

              {/* Row 5 - Full Width */}
              <div className="df-form-group df-form-grid-full">
                <label className="df-form-label">शेरा</label>
                <input
                  type="text"
                  className="df-input"
                  name="remark"
                  placeholder="शेरा प्रविष्ट करा"
                  value={allFormVal.remark}
                  onChange={handleChange}
                  disabled={saving}
                />
              </div>
            </div>

            {/* Actions */}
            <div className="df-form-actions">
              <button
                type="button"
                className="df-btn-danger"
                onClick={handlerReset}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="button"
                className="df-btn-secondary"
                onClick={handlerReset}
                disabled={saving}
              >
                Reset
              </button>
              <button
                type="submit"
                className="df-btn-primary"
                disabled={saving}
              >
                {saving ? 'Saving…' : 'Save Record'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

export default AvakJavakForm