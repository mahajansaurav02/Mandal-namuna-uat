import React, { memo } from 'react';
import { DownloadOutlined } from '@ant-design/icons';
import './mis.module.css';

/*
  Excel export for the DYSLR tab (उप भूमि अधीक्षक प्रगती अहवाल).
  Works like ExportToExcelFile: the visible control is a button, the data lives
  in a hidden <table> that is downloaded as .xls. It only formats the rows it is
  given (`rows`: array of 8-cell arrays, `total`: optional 8-cell array) - the
  figures are the same ones already shown in the on-screen table.
*/
const HEADERS = [
  'विभाग/जिल्हा',
  'जिल्ह्यांची संख्या',
  'तालुक्यांची संख्या',
  'एकूण गावांची संख्या',
  'उप-अधीक्षक भूमिअभिलेख यांनी आकारबंद भरण्यासाठी कामकाज सुरु केलेल्या गावांची संख्या',
  'आकारबंद पूर्ण भरून झालेल्या गावांची संख्या (%)',
  'गोषवारा पूर्ण भरून झालेल्या गावांची संख्या',
  'गोषवारा पूर्ण भरून झालेल्या गावांची सरासरी ( % )',
];

const ExportToExcelDyslrFile = (props) => {
  const tableId = props?.tableId || props?.btnName || 'GridDyslr';
  const downloadFileName = `${props?.filename || tableId}.xls`;

  const handleDownload = () => {
    if (typeof document === 'undefined') return;
    const table = document.getElementById(tableId);
    if (!table) return;

    const blob = new Blob([`\ufeff${table.outerHTML}`], {
      type: 'application/vnd.ms-excel;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', downloadFileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <button
        type="button"
        id={`${tableId}-xls-button`}
        className="download-table-xls-button"
        onClick={(e) => {
          // the button sits inside a clickable row title; don't toggle the row
          e.stopPropagation();
          handleDownload();
        }}
        style={{
          marginBottom: '10px',
          padding: '6px 12px',
          backgroundColor: '#1890ff',
          color: '#fff',
          border: 'none',
          borderRadius: '4px',
          cursor: 'pointer',
        }}
      >
        {props?.btnName === 'GridDivision' ? 'Download as XLS' : <DownloadOutlined />}
      </button>

      <div style={{ display: 'none' }}>
        <table id={tableId}>
          <thead>
            <tr>
              {HEADERS.map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(props?.rows || []).map((row, i) => (
              <tr key={`row-${i}`}>
                {row.map((cell, j) => (
                  <td key={`cell-${j}`}>{cell}</td>
                ))}
              </tr>
            ))}
            {props?.total && (
              <tr>
                {props.total.map((cell, j) => (
                  <td key={`total-${j}`}>{cell}</td>
                ))}
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
};

export default memo(ExportToExcelDyslrFile);
