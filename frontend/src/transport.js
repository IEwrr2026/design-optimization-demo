import axios from 'axios';
import { ElMessage } from 'element-plus';
import { saveAs } from 'file-saver';
import { dispatch } from './engine.js';

export const isRelogin = { show: false };

function assetUrl(path) {
  const base = new URL(import.meta.env.BASE_URL, location.href.split('#')[0]);
  return new URL(path.replace(/^\//, ''), base).href;
}

async function response(config) {
  const result = await dispatch(config);
  if (result?.asset) {
    const file = await fetch(assetUrl(result.asset));
    if (!file.ok) throw new Error('示例数据加载失败，请刷新页面后重试。');
    return config.responseType === 'blob' ? file.blob() : file.arrayBuffer();
  }
  if (result?.binaryText !== undefined) {
    const blob = new Blob([result.binaryText], { type: result.mimeType });
    return config.responseType === 'blob' ? blob : blob.arrayBuffer();
  }
  if (result?.binaryBase64 !== undefined) {
    const bytes = Uint8Array.from(atob(result.binaryBase64), character => character.charCodeAt(0));
    return config.responseType === 'blob' ? new Blob([bytes], { type: result.mimeType }) : bytes.buffer;
  }
  return result;
}

async function request(config) {
  try {
    const result = await response(config);
    if ((config.method || 'get').toLowerCase() !== 'get' && /surrogate-solve$|cad-model$|ansys-simulation\/|cable-routing\/(solve|model)$/.test(config.url)) {
      ElMessage.info({ message: '本次操作加载预计算或历史结果，未调用外部软件重新计算。', duration: 6500 });
    }
    return result;
  } catch (error) {
    ElMessage.warning({ message: error.message || '本地演示操作失败。', duration: 6000 });
    throw error;
  }
}

for (const method of ['get', 'delete']) request[method] = (url, config = {}) => request({ ...config, url, method });
for (const method of ['post', 'put']) request[method] = (url, data, config = {}) => request({ ...config, url, data, method });
export async function download(url, params, filename, config = {}) {
  const data = await request({ ...config, url, method: 'post', data: params, responseType: 'blob' });
  saveAs(data instanceof Blob ? data : new Blob([data]), filename);
}

// Preserve original download components, while routing their Axios calls locally.
axios.defaults.adapter = async config => ({ data: await response(config), status: 200, statusText: 'OK', headers: {}, config, request: {} });
export default request;
