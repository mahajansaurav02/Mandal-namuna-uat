/* eslint-disable prettier/prettier */
import React, { useState, useRef } from 'react'
import { Toast } from 'primereact/toast'
import '../../../scss/toast.scss'
import '../../../layout/DataEntryForm.css'
import api from 'src/api/api'

const API_URL = 'http://115.124.110.193:8091/echawdi/api/mandalNamuna/save'

const EMPTY_FORM = {
  gaoName: '',
  autho_certificate: '',
  AmountWritt: '',
  recoverdamt: '',
  treasuryPaymentDate: '',
  balancedQty: '',
  balanceValue: '',
  itemDesc: '',
  itemQty: '',
  purchaseDate: '',
  remark: '',
}

const ShaskiyMalmattavahiForm = () => {
  const toast = useRef(null)
  const [allFormVal, setAllFormVal] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
const SEVARTH_ID = localStorage.getItem('servarthId') || null// default for testing

  // ─── TODO: replace these with values from your auth / user context ───
  // const { user } = useAuth()
  const userContext = {
    ccode: '12345232789',
    districtCode: '4',
    talukaCode: '7',
    sevarthId: 'REVARPM8102',
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setAllFormVal((prev) => ({ ...prev, [name]: value }))
  }

  const handlerReset = () => setAllFormVal(EMPTY_FORM)

  // ─── Validation ───
  const validateForm = () => {
    const errors = []

    if (!allFormVal.itemDesc.trim()) {
      errors.push('वस्तुचे वर्णन (propertyDescription) आवश्यक आहे.')
    }

    if (allFormVal.itemQty && isNaN(Number(allFormVal.itemQty))) {
      errors.push('संख्या किंवा परिमाण अंकीय (numeric) असावे.')
    }

    if (allFormVal.AmountWritt && isNaN(Number(allFormVal.AmountWritt))) {
      errors.push('निर्लेखित रक्कम अंकीय (numeric) असावी.')
    }

    if (allFormVal.recoverdamt && isNaN(Number(allFormVal.recoverdamt))) {
      errors.push('वसुल केलेली रक्कम अंकीय (numeric) असावी.')
    }

    if (allFormVal.balanceValue && isNaN(Number(allFormVal.balanceValue))) {
      errors.push('शिल्लक संग्रह मूल्य अंकीय (numeric) असावे.')
    }

    // Date sanity check: purchase date should not be after treasury deposit
    if (
      allFormVal.purchaseDate &&
      allFormVal.treasuryPaymentDate &&
      allFormVal.purchaseDate > allFormVal.treasuryPaymentDate
    ) {
      errors.push('खरेदीची दिनांक कोषागार भरणा दिनांकापेक्षा नंतर नसावी.')
    }

    return errors
  }

  // ─── Build payload from form values ───
  const buildPayload = () => ({
    // Context fields
    districtCode: userContext.districtCode,
    talukaCode: userContext.talukaCode,
    ccode: userContext.ccode,
    sevarthId: SEVARTH_ID,
    activeFlag: true,

    // Property details
    propertyDescription: allFormVal.itemDesc.trim(),
    quantity: allFormVal.itemQty ? Number(allFormVal.itemQty) : null,
    purchasedDate: allFormVal.purchaseDate || null,
    authorisationCertificate: allFormVal.autho_certificate.trim() || null,

    // Financials & treasury
    writtenOffAmount: allFormVal.AmountWritt
      ? Number(allFormVal.AmountWritt)
      : null,
    collectedAmount: allFormVal.recoverdamt
      ? Number(allFormVal.recoverdamt)
      : null,
    dateOfDepositInTreasury: allFormVal.treasuryPaymentDate || null,

    // Balance / outstanding
    // NOTE: verify with backend — UI "balancedQty" mapped here by best guess.
    // If balance qty is a separate numeric field, this mapping must change.
    outstandingCollectionNumber: allFormVal.balancedQty.trim() || null,
    outstandingCollectionAmount: allFormVal.balanceValue
      ? Number(allFormVal.balanceValue)
      : null,

    remark: allFormVal.remark.trim() || null,

    // Note: `id`, `createdAt`, `updatedAt` are server-managed — omitted.
    // If your API requires `id: null` on create, add it here.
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
    console.log('Shaskiy Malmatta Vahi Payload:->', payload)

    setSaving(true)
    try {
      const response = await api.post(API_URL,payload, {
        // method: 'POST',
        // headers: {
        //   'Content-Type': 'application/json',
        //   Accept: 'application/json',
        //   // Authorization: `Bearer ${'eyJhbGciOiJIUzUxMiJ9.eyJzdWIiOiJSRVZTQkFNODYwMSIsImlhdCI6MTc5NDg5MTAyMSwiZXhwIjoxNzk0OTA5MDIxfQ.S8k10rLYwXo0NnwOdy7jDOk2Jp8PDBFRJHLRKlxa_YJMlLkdh3LdoRpsqa_TqjGsQisQb2-6H-rD5Vtq2OyNyQ'}`,
        //       Authorization: `Bearer ${'eyJhbGciOiJIUzUxMiJ9.eyJzdWIiOiJSRVZTQkFNODYwMSIsImlhdCI6MTc5NDkwMDE4OCwiZXhwIjoxNzk0OTE4MTg4fQ.9I-QRinfzYeNVUv3wBF94S-AuHfUcIApy8-CtjOdghNW9Rl9-uRai_jw6p2sNPZkx94nghAD4krS0YQXpnY67g'}`,  

        // },
       
      })

      if (!response.ok) {
        let serverMsg = `HTTP ${response.status}`
        try {
          const errJson = await response.json()
          serverMsg = errJson.message || errJson.error || serverMsg
        } catch {
          /* ignore non-JSON body */
        }
        throw new Error(serverMsg)
      }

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
          <h1 className="df-page-title">शासकीय मालमत्ता वही नमूना (Data Entry)</h1>
        </div>

        <div className="df-form-section">
          <form onSubmit={handleSave} noValidate>
            <div className="df-form-grid">
              {/* Row 1: Item Description (Full Width) */}
              <div className="df-form-group df-form-grid-full">
                <label className="df-form-label">
                  वस्तुचे वर्णन <span className="df-required">*</span>
                </label>
                <input
                  type="text"
                  className="df-input"
                  name="itemDesc"
                  placeholder="वस्तुचे वर्णन प्रविष्ट करा"
                  value={allFormVal.itemDesc}
                  onChange={handleChange}
                  disabled={saving}
                />
              </div>

              {/* Row 2: Quantity & Purchase Date */}
              <div className="df-form-group">
                <label className="df-form-label">संख्या किंवा परिमाण</label>
                <input
                  type="number"
                  min="0"
                  className="df-input"
                  name="itemQty"
                  placeholder="संख्या किंवा परिमाण"
                  value={allFormVal.itemQty}
                  onChange={handleChange}
                  disabled={saving}
                />
              </div>

              <div className="df-form-group">
                <label className="df-form-label">खरेदीची दिनांक</label>
                <input
                  type="date"
                  className="df-input"
                  name="purchaseDate"
                  value={allFormVal.purchaseDate}
                  onChange={handleChange}
                  disabled={saving}
                />
              </div>

              {/* Row 3: Certificate & Written Off Amount */}
              <div className="df-form-group">
                <label className="df-form-label">प्राधिकारपत्र किंवा प्रमाणक</label>
                <input
                  type="text"
                  className="df-input"
                  name="autho_certificate"
                  placeholder="प्राधिकारपत्र किंवा प्रमाणक"
                  value={allFormVal.autho_certificate}
                  onChange={handleChange}
                  disabled={saving}
                />
              </div>

              <div className="df-form-group">
                <label className="df-form-label">निर्लेखित केलेली रक्कम</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="df-input"
                  name="AmountWritt"
                  placeholder="निर्लेखित केलेली रक्कम"
                  value={allFormVal.AmountWritt}
                  onChange={handleChange}
                  disabled={saving}
                />
              </div>

              {/* Row 4: Treasury Date & Recovered Amount */}
              <div className="df-form-group">
                <label className="df-form-label">
                  कोषागारात भरणा केल्याची दिनांक
                </label>
                <input
                  type="date"
                  className="df-input"
                  name="treasuryPaymentDate"
                  value={allFormVal.treasuryPaymentDate}
                  onChange={handleChange}
                  disabled={saving}
                />
              </div>

              <div className="df-form-group">
                <label className="df-form-label">वसुल केलेली रक्कम</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="df-input"
                  name="recoverdamt"
                  placeholder="वसुल केलेली रक्कम"
                  value={allFormVal.recoverdamt}
                  onChange={handleChange}
                  disabled={saving}
                />
              </div>

              {/* Row 5: Balance Qty, Balance Value & Remark */}
              <div className="df-form-group">
                <label className="df-form-label">शिल्लक संग्रह संख्या</label>
                <input
                  type="text"
                  className="df-input"
                  name="balancedQty"
                  placeholder="शिल्लक संग्रह संख्या"
                  value={allFormVal.balancedQty}
                  onChange={handleChange}
                  disabled={saving}
                />
              </div>

              <div className="df-form-group">
                <label className="df-form-label">शिल्लक संग्रह मूल्य</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="df-input"
                  name="balanceValue"
                  placeholder="शिल्लक संग्रह मूल्य"
                  value={allFormVal.balanceValue}
                  onChange={handleChange}
                  disabled={saving}
                />
              </div>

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

export default ShaskiyMalmattavahiForm