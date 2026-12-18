// ============================================================================
// DEPRECATED: Replaced by RoleWiseLocationFilter (src/components/RoleWiseLocationFilter.jsx).
// Kept commented out for reference only — do not import.
// VillageSelector.css is still used by RoleWiseLocationFilter.
// ============================================================================

// import React, { useState, useEffect, useMemo } from 'react'
// import './VillageSelector.css'
//
// /* ------------------------------------------------------------------ */
// /*  Small presentational dropdown                                      */
// /* ------------------------------------------------------------------ */
// const FilterSelect = ({ label, name, value, options, onChange, disabled = false }) => (
//   <div className={`co-filter ${disabled ? 'co-filter--disabled' : ''}`}>
//     <label className="co-filter-label" htmlFor={`co-${name}`}>
//       {label}
//     </label>
//     <div className="co-filter-control">
//       <select
//         id={`co-${name}`}
//         className="co-filter-select"
//         name={name}
//         value={value}
//         onChange={onChange}
//         disabled={disabled}
//       >
//         <option value="">-- निवडा --</option>
//         {options?.map((opt) => (
//           <option key={opt.value} value={opt.value}>
//             {opt.label}
//           </option>
//         ))}
//       </select>
//       <span className="co-filter-chevron" aria-hidden="true">▾</span>
//     </div>
//   </div>
// )
//
// /* ------------------------------------------------------------------ */
// /*  Reusable Village Selector                                          */
// /* ------------------------------------------------------------------ */
// const VillageSelector = ({ onChange, initialRevenueYear = '2026-27' }) => {
//   const [villageData, setVillageData] = useState([])
//
//   useEffect(() => {
//     try {
//       const raw = localStorage.getItem('villageData')
//       if (raw) {
//         const parsed = JSON.parse(raw)
//         if (Array.isArray(parsed)) setVillageData(parsed)
//       }
//     } catch (err) {
//       console.error('Error parsing villageData from localStorage:', err)
//     }
//   }, [])
//
//   const districtName = useMemo(
//     () => localStorage.getItem('districtName') || '',
//     []
//   )
//
//   const talukaInfo = useMemo(() => {
//     const first = villageData[0]
//     if (!first) return { code: '', name: '' }
//     return {
//       code: first.talukaCode || '',
//       name: localStorage.getItem('talukaName') || '',
//     }
//   }, [villageData])
//
//   const circleInfo = useMemo(() => {
//     const first = villageData[0]
//     if (!first) return { code: '', name: '' }
//     return {
//       code: first.circleCode || '',
//       name: first.circleName || '',
//     }
//   }, [villageData])
//
//   const sajjaOptions = useMemo(() => {
//     const map = new Map()
//     villageData.forEach((v) => {
//       if (v.sajjaCode && v.sajjaName) {
//         map.set(v.sajjaCode, v.sajjaName)
//       }
//     })
//     return Array.from(map.entries())
//       .map(([value, label]) => ({ value, label }))
//       .sort((a, b) => a.label.localeCompare(b.label, 'mr'))
//   }, [villageData])
//
//   const [selectedSajja, setSelectedSajja] = useState('')
//   const [selectedVillage, setSelectedVillage] = useState('')
//   const [selectedRevenueYear, setSelectedRevenueYear] = useState(initialRevenueYear)
//
//   const villageOptions = useMemo(() => {
//     const filtered = selectedSajja
//       ? villageData.filter((v) => String(v.sajjaCode) === String(selectedSajja))
//       : villageData
//
//     return filtered
//       .map((v) => ({ value: v.cCode, label: v.villageName }))
//       .sort((a, b) => a.label.localeCompare(b.label, 'mr'))
//   }, [villageData, selectedSajja])
//
//   useEffect(() => {
//     if (selectedVillage) {
//       const stillValid = villageOptions.some((v) => v.value === selectedVillage)
//       if (!stillValid) setSelectedVillage('')
//     }
//   }, [selectedSajja, villageOptions, selectedVillage])
//
//   useEffect(() => {
//     const villageObj = villageData.find((v) => v.cCode === selectedVillage)
//     const sajjaObj = villageData.find(
//       (v) => String(v.sajjaCode) === String(selectedSajja)
//     )
//
//     onChange?.({
//       village: selectedVillage,
//       villageName: villageObj?.villageName || '',
//       sajja: selectedSajja,
//       sajjaName: sajjaObj?.sajjaName || '',
//       revenueYear: selectedRevenueYear,
//       talukaCode: talukaInfo.code,
//       circleCode: circleInfo.code,
//     })
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [selectedVillage, selectedSajja, selectedRevenueYear, villageData])
//
//   const handleSajjaChange = (e) => {
//     setSelectedSajja(e.target.value)
//     setSelectedVillage('')
//   }
//   const handleVillageChange = (e) => setSelectedVillage(e.target.value)
//   const handleRevenueYearChange = (e) => setSelectedRevenueYear(e.target.value)
//
//   return (
//     <div className="co-filter-bar">
//       <div className="co-filters-group">
//         <FilterSelect
//           label="जिल्हा"
//           name="district"
//           value={districtName}
//           options={districtName ? [{ value: districtName, label: districtName }] : []}
//           disabled
//         />
//         <FilterSelect
//           label="तालुका"
//           name="taluka"
//           value={talukaInfo.name}
//           options={talukaInfo.name ? [{ value: talukaInfo.name, label: talukaInfo.name }] : []}
//           disabled
//         />
//         <FilterSelect
//           label="मंडळ"
//           name="circle"
//           value={circleInfo.name}
//           options={circleInfo.name ? [{ value: circleInfo.name, label: circleInfo.name }] : []}
//           disabled
//         />
//         <FilterSelect
//           label="सजा"
//           name="sajja"
//           value={selectedSajja}
//           options={sajjaOptions}
//           onChange={handleSajjaChange}
//         />
//         <FilterSelect
//           label="गाव"
//           name="village"
//           value={selectedVillage}
//           options={villageOptions}
//           onChange={handleVillageChange}
//         />
//         <FilterSelect
//           label="महसूल वर्ष"
//           name="revenueYear"
//           value={selectedRevenueYear}
//           options={[
//             { value: '2026-27', label: '2026-27' },
//             { value: '2025-26', label: '2025-26' },
//           ]}
//           onChange={handleRevenueYearChange}
//         />
//       </div>
//     </div>
//   )
// }
//
// export default VillageSelector
