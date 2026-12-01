// Driver photos stored in this project, keyed by driverId as the standings API spells it
// (e.g. "perez", "max_verstappen"). They show in every season that driver appears in.
// To add one, put the image in public/images/drivers and add a line here.
//
// These take priority over OpenF1's headshot_url (see getDriverHeadshots in app/lib/openf1.js),
// which either lags behind mid-season team changes (still serving a driver's old-team photo) or,
// for brand-new rookies, only has F1's generic "no photo available" silhouette.
export const LOCAL_DRIVER_PHOTOS = {
    perez: '/images/drivers/perez.png', // was showing old Red Bull kit; now Cadillac
    bottas: '/images/drivers/bottas.png', // was showing old Sauber/Stake kit; now Cadillac
    bortoleto: '/images/drivers/bortoleto.png', // official Audi studio portrait
    hulkenberg: '/images/drivers/hulkenberg.png', // official Audi studio portrait
    hadjar: '/images/drivers/hadjar.png', // was showing old Racing Bulls kit; now Red Bull
    arvid_lindblad: '/images/drivers/lindblad.png', // rookie; OpenF1 only had the generic silhouette
};
