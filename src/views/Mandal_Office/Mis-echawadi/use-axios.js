import React from 'react';
import { useCallback } from 'react';
import axios from 'axios';
import { useModel } from 'src/Models/useModel.js';
import { notification, message } from 'antd';

const useAxios = () => {
  const { token } = useModel('Auth');

  const echHost = localStorage.getItem('echHost');
  const mhrHost = localStorage.getItem('mhrHost');
  const echDbName = localStorage.getItem('echDbName');
  const echSchemaName = localStorage.getItem('echSchemaName');
  const mhrDbName = localStorage.getItem('mhrDbName');
  const mhrSchemaName = localStorage.getItem('mhrSchemaName');
  const servarthId = localStorage.getItem('servarthId');

  const langType =
    localStorage.getItem('umi_locale') === 'ma-IN'
      ? 'mr-IN'
      : 'en-US';

  const customMessageError = (msgData) => {
    message.info(msgData);
  };

  const openNotification = (type, placement) => {
    notification[type]({
      message: 'Data Fetched',
      description: 'Modification Data for Village fetched!',
      placement,
      onClick: () => {
        console.log('Notification Clicked!');
      },
    });
  };

  const sendRequest = useCallback(
    async (url, type = 'GET', reqData, callback, errorCallback) => {
      try {
        const response = await axios({
          method: type.toLowerCase(),
          url,
          data: reqData,
          headers: {
            'Accept-Language': langType,
            Authorization: `Bearer ${token}`,
            echHost,
            mhrHost,
            echDbName,
            echSchemaName,
            mhrDbName,
            mhrSchemaName,
            servarthId,
          },
        });

        if (response?.data?.status === 'FAILURE') {
          console.log(
            response?.data?.message || 'Something went wrong.'
          );
        }

        if (typeof callback === 'function') {
          callback(response);
        }

        return response;
      } catch (error) {
        console.error('Axios Error:', error);

        const errorMessage =
          error?.response?.data?.message ||
          error?.response?.data?.error ||
          error?.response?.data?.msg ||
          error?.message ||
          'Request failed. Please try again.';


        if (typeof errorCallback === 'function') {
          errorCallback(error?.response);
        }

        return null;
      }
    },
    [
      token,
      langType,
      echHost,
      mhrHost,
      echDbName,
      echSchemaName,
      mhrDbName,
      mhrSchemaName,
      servarthId,
    ],
  );

  return {
    sendRequest,
    customMessageError,
    openNotification,
  };
};

export default useAxios;