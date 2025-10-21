/**
 * UUID generation and management utilities
 */

/**
 * Generates a random UUID v4
 * @returns {string} A randomly generated UUID
 */
export function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

/**
 * Gets the device UUID from localStorage or creates a new one if it doesn't exist
 * @returns {string} The device UUID
 */
export function getDeviceUUID() {
  let deviceUUID = localStorage.getItem('deviceUUID');
  
  if (!deviceUUID) {
    deviceUUID = generateUUID();
    localStorage.setItem('deviceUUID', deviceUUID);
    console.log('New device UUID generated and saved:', deviceUUID);
  }
  
  return deviceUUID;
}

/**
 * Checks if a device UUID exists in localStorage
 * @returns {boolean} True if a device UUID exists, false otherwise
 */
export function hasDeviceUUID() {
  return !!localStorage.getItem('deviceUUID');
}

/**
 * Resets the device UUID (generates a new one)
 * @returns {string} The new device UUID
 */
export function resetDeviceUUID() {
  const newUUID = generateUUID();
  localStorage.setItem('deviceUUID', newUUID);
  console.log('Device UUID reset to:', newUUID);
  return newUUID;
}