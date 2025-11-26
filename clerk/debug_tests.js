console.log('Debug script loaded successfully!');
document.addEventListener('DOMContentLoaded', () => {
  console.log('DOM fully loaded');
  fetch('https://api.lab.claude24.com/api/v1/tests')
    .then(response => {
      console.log('Response status:', response.status);
      return response.json();
    })
    .then(data => {
      console.log('Full data:', data);
    })
    .catch(error => {
      console.error('Fetch error:', error);
    });
});
