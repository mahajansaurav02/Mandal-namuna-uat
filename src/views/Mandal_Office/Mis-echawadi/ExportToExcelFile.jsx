import React, { memo } from 'react';
import { DownloadOutlined } from '@ant-design/icons';
import './dashboard.module.css';

const ExportToExcelFile = (props) => {
  const tableId = props?.btnName || 'exportTable';
  const downloadFileName = `${props?.filename || tableId}.xls`;

  const handleDownload = () => {
    if (typeof document === 'undefined') return;
    const table = document.getElementById(tableId);
    if (!table) return;

    const htmlContent = `\ufeff${table.outerHTML}`;
    const blob = new Blob([htmlContent], {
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
        onClick={handleDownload}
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
              <th>विभाग/जिल्हा</th>
              <th>जिल्हे</th>
              <th>तालुके</th>
              <th>एकूण गावांची संख्या</th>
              <th>गांव नमुन्या मध्ये केलेल्या एकूण नोंदीची संख्या</th>
              <th>गावनमुने पूर्ण भरलेबाबत घोषणा केलेली गाव संख्या</th>
              <th colSpan="3">अशी गावे ज्यांनी मागणी निश्चिती प्रक्रिया पुर्ण केलेली नाही.</th>
              <th>१००% मागणी निश्चिती केलेली गांव संख्या</th>
              <th>१००% वसूली झालेल्या गावांची संख्या</th>
            </tr>
            <tr>
              <th colSpan="6"></th>
              <th>ई-चावडी प्रणाली- मध्ये एक ही खातेदारांची मागणी निश्चिती न केल्याने वसुली न करणाऱ्या गावांची संख्या</th>
              <th>१००% मागणी निश्चिती न करता वसूली सुरू केलेल्या गावांची संख्या</th>
              <th>एकुण</th>
            </tr>
          </thead>
          <tbody>
            {(props?.data || []).map((val, i) => (
              <tr key={`division-${val?.divisionCode || i}`}>
                <td>{val?.divisionName}</td>
                <td>{val?.districtsCount}</td>
                <td>{val?.totalTaluka}</td>
                <td>{val?.totalVillages}</td>
                <td>{val?.totalEntry}</td>
                <td>{val?.totalGaonNamunaCount}</td>
                <td>{val?.demandCount}</td>
                <td>{val?.vasuliWithoutDemandCount}</td>
                <td>{val?.totalOfSevenEight}</td>
                <td>{val?.totalDemandCompletedCount}</td>
                <td>{val?.vasuliCompletedCount}</td>
              </tr>
            ))}
            {(props?.dataDistrict || []).map((val, i) => (
              <tr key={`district-${val?.districtCode || i}`}>
                <td>{val?.districtName}</td>
                <td>{val?.districtsCount}</td>
                <td>{val?.totalTaluka}</td>
                <td>{val?.totalVillages}</td>
                <td>{val?.totalEntry}</td>
                <td>{val?.totalGaonNamunaCount}</td>
                <td>{val?.demandCount}</td>
                <td>{val?.vasuliWithoutDemandCount}</td>
                <td>{val?.totalOfSevenEight}</td>
                <td>{val?.totalDemandCompletedCount}</td>
                <td>{val?.vasuliCompletedCount}</td>
              </tr>
            ))}
            {(props?.dataTaluka || []).map((val, i) => (
              <tr key={`taluka-${val?.talukaCode || i}`}>
                <td>{val?.talukaName}</td>
                <td>0</td>
                <td>1</td>
                <td>{val?.totalVillages}</td>
                <td>{val?.totalEntry}</td>
                <td>{val?.totalGaonNamunaCount}</td>
                <td>{val?.demandCount}</td>
                <td>{val?.vasuliWithoutDemandCount}</td>
                <td>{val?.totalOfSevenEight}</td>
                <td>{val?.totalDemandCompletedCount}</td>
                <td>{val?.vasuliCompletedCount}</td>
              </tr>
            ))}
            {props?.btnName === 'GridDivision' && (
              <tr>
                <td>एकूण</td>
                <td>{props?.total?.districtsCount}</td>
                <td>{props?.total?.totalTalukaT}</td>
                <td>{props?.total?.totalVillagesT}</td>
                <td>{props?.total?.totalEntryT}</td>
                <td>{props?.total?.totalGaonNamunaCountT}</td>
                <td>{props?.total?.demandCountT}</td>
                <td>{props?.total?.vasuliWithoutDemandCountT}</td>
                <td>{props?.total?.totalOfSevenEightT}</td>
                <td>{props?.total?.totalDemandCompletedCountT}</td>
                <td>{props?.total?.vasuliCompletedCountT}</td>
              </tr>
            )}
            {props?.btnName === 'GridDistrict' && (
              <tr>
                <td>एकूण</td>
                <td>{props?.totalDistrict?.districtsCount}</td>
                <td>{props?.totalDistrict?.totalTalukaT}</td>
                <td>{props?.totalDistrict?.totalVillagesT}</td>
                <td>{props?.totalDistrict?.totalEntryT}</td>
                <td>{props?.totalDistrict?.totalGaonNamunaCountT}</td>
                <td>{props?.totalDistrict?.demandCountT}</td>
                <td>{props?.totalDistrict?.vasuliWithoutDemandCountT}</td>
                <td>{props?.totalDistrict?.totalOfSevenEightT}</td>
                <td>{props?.totalDistrict?.totalDemandCompletedCountT}</td>
                <td>{props?.totalDistrict?.vasuliCompletedCountT}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
};

export default memo(ExportToExcelFile);