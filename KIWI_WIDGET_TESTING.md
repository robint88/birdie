# Kiwi.com Widget Testing Guide

## Overview
This branch adds the first third-party flight search widget to Birdie - a Kiwi.com/Travelpayouts flight search widget on watch detail pages.

## Implementation Details

### Files Changed
- `src/components/KiwiSearchWidget.jsx` - New client component that renders the widget
- `src/app/dashboard/watch/[id]/page.js` - Integrated widget into watch detail page

### Widget Behavior
- **Visibility**: Only appears when a watch has alerts (watch.alerts.length > 0)
- **Position**: After "Latest flight found" section, before "Price history" section
- **Data**: Dynamically filled with real watch data (IATA codes, dates, trip type)
- **Loading**: Asynchronous script loading, non-blocking (uses `async` and `defer` attributes)

### URL Generation
The widget URL is built dynamically using watch data:
```
https://tpwgt.com/content?
  currency=gbp
  &trs=557966
  &shmarker=759753
  &powered_by=true
  &locale=en
  &from_name=[DEPARTURE_IATA]    // e.g., MAN
  &to_name=[DESTINATION_IATA]    // e.g., BCN
  &departure=[YYYY-MM-DD]        // e.g., 2027-05-28
  &return=[YYYY-MM-DD]           // Only for round-trip watches
  &campaign_id=111
  &promo_id=4484
```

### Example
For a watch: Manchester → Barcelona, departing May 28, 2027, return May 31, 2027
```
https://tpwgt.com/content?currency=gbp&trs=557966&shmarker=759753&powered_by=true&locale=en&from_name=MAN&to_name=BCN&departure=2027-05-28&campaign_id=111&promo_id=4484&return=2027-05-31
```

## Manual Testing Steps

### Prerequisites
1. Dev server running: `npm run dev`
2. Have a watch with at least one alert (price found below target)
   - Existing test watch: ID `cms1vpgvs0001ky0400zivg4j` (MAN→BCN)

### Testing Checklist

1. **Page Load Speed**
   - [ ] Navigate to a watch detail page with alerts
   - [ ] Page loads without noticeable lag
   - [ ] Widget loads asynchronously (doesn't block page rendering)
   - [ ] Browser DevTools Network tab shows widget script loads after page content

2. **Widget Appearance**
   - [ ] Heading "Search flights for this route" is visible
   - [ ] Disclaimer text appears: "Search real flights for this route on Kiwi.com. Using this costs you nothing extra..."
   - [ ] Widget container has proper styling (rounded corners, border, padding)
   - [ ] Widget appears ONLY on alerted watches (not on watches without alerts)

3. **Widget Functionality**
   - [ ] Widget loads and renders (check for Kiwi.com widget interface)
   - [ ] Widget is NOT broken/unstyled
   - [ ] Departure city/code is correctly populated
   - [ ] Destination city/code is correctly populated
   - [ ] Departure date is correct
   - [ ] Return date is correct (for round-trip watches)
   - [ ] One-way vs round-trip logic works correctly

4. **Conflict Detection**
   - [ ] Clerk authentication still works (page loads when logged in)
   - [ ] Travelpayouts Drive verification script still loads
   - [ ] No console JavaScript errors
   - [ ] No layout shift or spacing issues
   - [ ] Alert history and other page sections render correctly

5. **Responsive Design**
   - [ ] Widget displays correctly on desktop
   - [ ] Widget displays correctly on tablet
   - [ ] Widget displays correctly on mobile
   - [ ] Text is readable at all breakpoints

## Expected Widget Appearance

The widget will appear as:
- A framing section with heading and description text
- A bordered card container (rounded corners, subtle shadow)
- Inside: The Kiwi.com flight search widget (typically shows search form or flight results)
- Non-intrusive: Does not overlap with other page content

## Troubleshooting

### Widget doesn't appear
- Check that watch has alerts (watch.alerts.length > 0)
- Check browser console for errors
- Verify script source loads from tpwgt.com

### Widget appears broken/unstyled
- Check CSS cascade (widget inherits Tailwind classes)
- Verify container div has correct classes
- Check for CSP conflicts blocking third-party styles

### Page loads slowly
- Check Network tab for slow script requests
- Verify script has `async` and `defer` attributes
- Check if Kiwi widget is causing render blocking

## Next Steps After Testing

1. If all tests pass: Merge to main and deploy
2. If issues found: Document and fix specific issues
3. Monitor production for any performance/UX issues
