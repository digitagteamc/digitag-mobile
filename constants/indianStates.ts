// India's 28 states and 8 union territories, used by the Brand home's "Creators by location".
// Profile locations are free text ("Hyderabad", "Hyderabad, Telangana, India", "Vizag"), so a state is
// recognised by its own name / aliases first and by its main cities otherwise.

export type IndianState = {
    /** Also the image name in assets/welcome/brand/states. */
    id: string;
    name: string;
    /** Shorter name for the small card. */
    short?: string;
    aliases?: string[];
    /** Main cities, with the spellings people actually type. */
    cities: string[];
};

export const INDIAN_STATES: IndianState[] = [
    { id: 'andhra-pradesh', name: 'Andhra Pradesh', cities: ['Visakhapatnam', 'Vizag', 'Vijayawada', 'Guntur', 'Tirupati', 'Kakinada', 'Nellore', 'Kurnool', 'Rajahmundry', 'Anantapur', 'Kadapa', 'Eluru', 'Amalapuram', 'Kandukur', 'Ongole'] },
    { id: 'arunachal-pradesh', name: 'Arunachal Pradesh', cities: ['Itanagar', 'Tawang', 'Ziro', 'Pasighat'] },
    { id: 'assam', name: 'Assam', cities: ['Guwahati', 'Dibrugarh', 'Silchar', 'Jorhat', 'Tezpur'] },
    { id: 'bihar', name: 'Bihar', cities: ['Patna', 'Gaya', 'Muzaffarpur', 'Bhagalpur', 'Darbhanga'] },
    { id: 'chhattisgarh', name: 'Chhattisgarh', aliases: ['Chattisgarh'], cities: ['Raipur', 'Bhilai', 'Bilaspur', 'Durg'] },
    { id: 'goa', name: 'Goa', cities: ['Panaji', 'Panjim', 'Margao', 'Mapusa', 'Vasco da Gama'] },
    { id: 'gujarat', name: 'Gujarat', cities: ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Gandhinagar', 'Bhavnagar', 'Jamnagar'] },
    { id: 'haryana', name: 'Haryana', cities: ['Gurugram', 'Gurgaon', 'Faridabad', 'Panipat', 'Ambala', 'Karnal', 'Hisar', 'Rohtak'] },
    { id: 'himachal-pradesh', name: 'Himachal Pradesh', cities: ['Shimla', 'Manali', 'Dharamshala', 'Mandi', 'Solan', 'Kullu'] },
    { id: 'jharkhand', name: 'Jharkhand', cities: ['Ranchi', 'Jamshedpur', 'Dhanbad', 'Bokaro', 'Deoghar'] },
    { id: 'karnataka', name: 'Karnataka', cities: ['Bengaluru', 'Bangalore', 'Mysuru', 'Mysore', 'Mangaluru', 'Mangalore', 'Hubli', 'Belagavi', 'Ballari', 'Ballary', 'Bellary', 'Kumta', 'Udupi'] },
    { id: 'kerala', name: 'Kerala', cities: ['Kochi', 'Cochin', 'Thiruvananthapuram', 'Trivandrum', 'Kozhikode', 'Calicut', 'Thrissur', 'Alappuzha', 'Alapuzha', 'Kollam', 'Kannur'] },
    { id: 'madhya-pradesh', name: 'Madhya Pradesh', cities: ['Bhopal', 'Indore', 'Gwalior', 'Jabalpur', 'Ujjain'] },
    { id: 'maharashtra', name: 'Maharashtra', cities: ['Mumbai', 'Pune', 'Nagpur', 'Nashik', 'Thane', 'Kolhapur', 'Solapur'] },
    { id: 'manipur', name: 'Manipur', cities: ['Imphal', 'Churachandpur'] },
    { id: 'meghalaya', name: 'Meghalaya', cities: ['Shillong', 'Tura', 'Cherrapunji'] },
    { id: 'mizoram', name: 'Mizoram', cities: ['Aizawl', 'Lunglei'] },
    { id: 'nagaland', name: 'Nagaland', cities: ['Kohima', 'Dimapur', 'Mokokchung'] },
    { id: 'odisha', name: 'Odisha', aliases: ['Orissa'], cities: ['Bhubaneswar', 'Cuttack', 'Puri', 'Rourkela', 'Sambalpur'] },
    { id: 'punjab', name: 'Punjab', cities: ['Ludhiana', 'Amritsar', 'Jalandhar', 'Patiala', 'Mohali', 'Bathinda'] },
    { id: 'rajasthan', name: 'Rajasthan', cities: ['Jaipur', 'Jodhpur', 'Udaipur', 'Kota', 'Ajmer', 'Jaisalmer', 'Bikaner'] },
    { id: 'sikkim', name: 'Sikkim', cities: ['Gangtok', 'Namchi', 'Pelling'] },
    { id: 'tamil-nadu', name: 'Tamil Nadu', aliases: ['Tamilnadu'], cities: ['Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli', 'Trichy', 'Salem', 'Erode', 'Vellore', 'Tirunelveli'] },
    { id: 'telangana', name: 'Telangana', cities: ['Hyderabad', 'Hyderbad', 'Secunderabad', 'Madhapur', 'Warangal', 'Karimnagar', 'Nizamabad', 'Khammam', 'Mahbubnagar', 'Gadwal', 'Nalgonda'] },
    { id: 'tripura', name: 'Tripura', cities: ['Agartala'] },
    { id: 'uttar-pradesh', name: 'Uttar Pradesh', cities: ['Lucknow', 'Noida', 'Kanpur', 'Varanasi', 'Agra', 'Ghaziabad', 'Prayagraj', 'Allahabad', 'Meerut'] },
    { id: 'uttarakhand', name: 'Uttarakhand', aliases: ['Uttaranchal'], cities: ['Dehradun', 'Haridwar', 'Rishikesh', 'Nainital', 'Haldwani'] },
    { id: 'west-bengal', name: 'West Bengal', cities: ['Kolkata', 'Calcutta', 'Howrah', 'Siliguri', 'Durgapur', 'Asansol', 'Darjeeling'] },
    { id: 'andaman-nicobar', name: 'Andaman & Nicobar Islands', short: 'Andaman & Nicobar', aliases: ['Andaman', 'Nicobar'], cities: ['Port Blair'] },
    { id: 'chandigarh', name: 'Chandigarh', cities: [] },
    { id: 'dadra-nagar-haveli-daman-diu', name: 'Dadra & Nagar Haveli and Daman & Diu', short: 'Daman & Diu', aliases: ['Dadra', 'Daman', 'Diu'], cities: ['Silvassa'] },
    { id: 'delhi', name: 'Delhi', cities: [] },
    { id: 'jammu-kashmir', name: 'Jammu & Kashmir', aliases: ['Jammu', 'Kashmir'], cities: ['Srinagar', 'Anantnag', 'Baramulla', 'Doda'] },
    { id: 'ladakh', name: 'Ladakh', cities: ['Leh', 'Kargil'] },
    { id: 'lakshadweep', name: 'Lakshadweep', cities: ['Kavaratti', 'Agatti'] },
    { id: 'puducherry', name: 'Puducherry', aliases: ['Pondicherry'], cities: ['Karaikal', 'Yanam'] },
];

const pattern = (words: string[]) =>
    new RegExp(`\\b(?:${words.map((w) => w.toLowerCase().replace(/\s+/g, '\\s+')).join('|')})\\b`);

const MATCHERS = INDIAN_STATES.map((s) => ({
    id: s.id,
    name: pattern([s.name, ...(s.aliases ?? [])]),
    city: s.cities.length ? pattern(s.cities) : null,
}));

/** State id for a free-text location, or null. A state's name wins over a city; the first one written wins. */
export function stateIdOf(location?: string | null): string | null {
    const text = (location || '').toLowerCase();
    if (!text) return null;
    for (const kind of ['name', 'city'] as const) {
        let best: { id: string; at: number } | null = null;
        for (const m of MATCHERS) {
            const at = m[kind]?.exec(text)?.index ?? -1;
            if (at >= 0 && (!best || at < best.at)) best = { id: m.id, at };
        }
        if (best) return best.id;
    }
    return null;
}

/** Location searches that together find a state's people (the API matches one piece of text at a time). */
export function stateSearchTerms(id: string): string[] {
    const s = INDIAN_STATES.find((x) => x.id === id);
    if (!s) return [];
    // "Andaman & Nicobar Islands" is rarely typed in full; its aliases cover it.
    const names = s.name.includes('&') ? (s.aliases ?? []) : [s.name, ...(s.aliases ?? [])];
    return [...names, ...s.cities];
}
