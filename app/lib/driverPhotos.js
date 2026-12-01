import 'server-only';
import { getDrivers } from './data';
import { getDriverHeadshots } from './openf1';
import { CURRENT_SEASON } from './season';
import { LOCAL_DRIVER_PHOTOS } from '../utils/driverPhotos';

// One photo per driver, keyed by driverId and used for every season they raced in.
// OpenF1 photos are listed by three-letter code, and codes get reused (VER was Vergne
// before Verstappen), so they are matched to ids through the current season only.
export async function getDriverPhotos() {
    const [{ data: drivers }, headshots] = await Promise.all([
        getDrivers(CURRENT_SEASON),
        getDriverHeadshots(),
    ]);
    const photos = {};
    drivers.forEach(driver => {
        if (headshots[driver.code]) photos[driver.driverId] = headshots[driver.code];
    });
    // Photos stored in this project take priority.
    return { ...photos, ...LOCAL_DRIVER_PHOTOS };
}
