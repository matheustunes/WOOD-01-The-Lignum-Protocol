import CampaignState from './CampaignState.js';

// Campaign state belongs to this running session; demo runs never mutate it.
export const campaign = new CampaignState();
