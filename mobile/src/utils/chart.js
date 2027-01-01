// Round tick values for an axis: 1, 2, 2.5 or 5 times a power of ten.
export const niceStep = (max) => {
    const rough = max / 4 || 1;
    const power = 10 ** Math.floor(Math.log10(rough));
    return [1, 2, 2.5, 5, 10].map(m => m * power).find(step => step >= rough);
};
