import React from 'react'
import {
  cilDescription,
  cilSpeedometer,
  cilSpreadsheet,
  cilApplicationsSettings,
  cilLibraryBuilding,
  cilTransfer,
  cilListRich,
  cilSettings,
  cilChart,
  cilBarChart,          // ← add this icon for MIS
} from '@coreui/icons'
import CIcon from '@coreui/icons-react'

const _nav = [
  {
    name: 'Dashboard',
    to: '/dashboard',
    icon: <CIcon icon={cilSpeedometer} customClassName="nav-icon" />,
  },

  // ✅ MIS standalone link (added)
  {
    name: 'MIS',
    to: '/Mandal_Office/mis',
    icon: <CIcon icon={cilBarChart} customClassName="nav-icon" />,
  },

  {
    name: 'मंडळ अहवाल',
    icon: <CIcon icon={cilChart} customClassName="nav-icon" />,
    items: [
      {
        name: <span style={{ fontSize: '13px' }}>कार्यरत ग्रा.म. अधिकारी माहिती अहवाल</span>,
        to: '/Mandal_Office/mandal-namuna-1',
        icon: <CIcon icon={cilDescription} customClassName="nav-icon" />,
      },
      {
        name: <span style={{ fontSize: '13px' }}>शासकीय मालमत्ता नोंदवही</span>,
        to: '/Mandal_Office/mandal-namuna-2',
        icon: <CIcon icon={cilDescription} customClassName="nav-icon" />,
      },
      {
        name: <span style={{ fontSize: '13px' }}>आवक जावक नोंदवही</span>,
        to: '/Mandal_Office/mandal-namuna-3',
        icon: <CIcon icon={cilDescription} customClassName="nav-icon" />,
      },
      {
        name: <span style={{ fontSize: '13px' }}>साजानिहाय विवादग्रस्त फेरफरांची नोंदवही</span>,
        to: '/Mandal_Office/mandal-namuna-4',
        icon: <CIcon icon={cilDescription} customClassName="nav-icon" />,
      },
      {
        name: <span style={{ fontSize: '13px' }}>इनाम व वतन जमिनीची नोंदवही</span>,
        to: '/Mandal_Office/mandal-namuna-5',
        icon: <CIcon icon={cilDescription} customClassName="nav-icon" />,
      },
      {
        name: <span style={{ fontSize: '13px' }}>शासकीय जमिनीची नोंदवही</span>,
        to: '/Mandal_Office/mandal-namuna-6',
        icon: <CIcon icon={cilDescription} customClassName="nav-icon" />,
      },
      {
        name: <span style={{ fontSize: '13px' }}>शासनाने निहित केलेल्या विविध जमिनीची नोंदवही (ब)</span>,
        to: '/Mandal_Office/mandal-namuna-6-b',
        icon: <CIcon icon={cilDescription} customClassName="nav-icon" />,
      },
    ],
  },

  {
    name: 'Master Form',
    icon: <CIcon icon={cilApplicationsSettings} customClassName="nav-icon" />,
    items: [
      {
        name: <span style={{ fontSize: '13px' }}>आवक जावक नोंदवाहि नमूना</span>,
        to: '/Mandal_Office/avakjavakform',
        icon: <CIcon icon={cilTransfer} customClassName="nav-icon" />,
      },
      {
        name: <span style={{ fontSize: '13px' }}>शासकीय मालमत्ता वही नमूना</span>,
        to: '/Mandal_Office/shaskiymalmattavahiform',
        icon: <CIcon icon={cilLibraryBuilding} customClassName="nav-icon" />,
      },
    ],
  },
]

export default _nav