/** From 10 at night to 5 in the morning, on the phone's own clock, King Sol is in bed. */
export const isNight = (now = new Date()) => now.getHours() >= 22 || now.getHours() < 5;
