import useAuthStore from '../store/authStore';

/**
 * useWorkerType hook
 * Single source of truth for all worker-type-specific UI differences
 */
const useWorkerType = () => {
  const user = useAuthStore((state) => state.user);

  if (!user) {
    return {
      workerType: 'gramin', // Fallback
      isUrban: false,
      isRural: true,
      labels: {},
      awcCode: '',
      centerName: '',
    };
  }

  const isUrban = user.workerType === 'sheri' || user.areaType === 'urban';
  const isRural = !isUrban;

  // We map the translation keys instead of literal Hindi strings, as
  // translations will handle the rendering based on the locale setting
  const labels = {
    area: isUrban ? 'Ward' : 'Village',
    areaTranslationKey: isUrban ? 'communities.ward' : 'communities.village',
    locality: isUrban ? 'Nagar Palika' : 'Gram Panchayat',
    location: isUrban 
      ? `${user.wardName || 'Ward'}, ${user.cityName || 'City'}` 
      : `${user.villageName || 'Village'}, ${user.tehsilName || 'Tehsil'} Tehsil`,
    workerTypeHindi: isUrban ? 'शहरी आंगनवाड़ी कार्यकर्ता' : 'ग्रामीण आंगनवाड़ी कार्यकर्ता',
    workerTypeEnglish: isUrban ? 'Sheri Anganwadi Worker' : 'Gramin Anganwadi Worker',
    workerTypeTranslationKey: isUrban ? 'profile.sheriWorker' : 'profile.graminWorker'
  };

  return {
    workerType: isUrban ? 'sheri' : 'gramin',
    isUrban,
    isRural,
    labels,
    awcCode: user.awcCode,
    centerName: user.centerName,
  };
};

export default useWorkerType;
