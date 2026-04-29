import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-analytics.js";
import { getFirestore, collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDYrxVEM3HjPrpDISj6NpfDjIw90EiW7ms",
  authDomain: "e-spam.firebaseapp.com",
  projectId: "e-spam",
  storageBucket: "e-spam.firebasestorage.app",
  messagingSenderId: "319327097127",
  appId: "1:319327097127:web:90736c1a4b526cb64dd902",
  measurementId: "G-XQM3SHEZ33"
};

const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const db = getFirestore(app);

document.addEventListener('DOMContentLoaded', () => {
    const analyzeBtn = document.getElementById('analyze-btn');
    const emailInput = document.getElementById('email-input');
    const resultsSection = document.getElementById('results');
    const btnText = document.querySelector('.btn-text');
    const spinner = document.getElementById('spinner');

    const statusBadge = document.getElementById('status-badge');
    const scoreText = document.getElementById('score-text');
    const scoreBar = document.getElementById('score-bar');
    const reasonsList = document.getElementById('reasons-list');
    const highlightedText = document.getElementById('highlighted-text');

    analyzeBtn.addEventListener('click', async () => {
        const text = emailInput.value.trim();
        if (!text) return;

        // UI Loading State
        btnText.textContent = 'Analyzing...';
        spinner.style.display = 'block';
        analyzeBtn.disabled = true;
        resultsSection.classList.add('hidden');
        scoreBar.style.width = '0%';

        try {
            const response = await fetch('/analyze', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ text })
            });

            const data = await response.json();
            
            // Save to Firebase Firestore
            try {
                await addDoc(collection(db, "analyzed_emails"), {
                    emailText: text,
                    score: data.score,
                    isSpam: data.isSpam,
                    suspiciousWords: data.suspiciousWords || [],
                    reasons: data.reasons || [],
                    timestamp: serverTimestamp()
                });
                console.log("Analysis saved to Firebase.");
            } catch (e) {
                console.error("Error saving to Firebase: ", e);
            }
            
            // Wait slightly for smooth animation feel
            setTimeout(() => {
                renderResults(data, text);
                
                // Reset Button
                btnText.textContent = 'Analyze Email';
                spinner.style.display = 'none';
                analyzeBtn.disabled = false;
                resultsSection.classList.remove('hidden');
            }, 500);

        } catch (error) {
            console.error('Analysis failed:', error);
            alert('Failed to analyze email. Is the server running?');
            btnText.textContent = 'Analyze Email';
            spinner.style.display = 'none';
            analyzeBtn.disabled = false;
        }
    });

    function renderResults(data, originalText) {
        // Status Badge
        if (data.isSpam) {
            statusBadge.textContent = 'Spam Detected';
            statusBadge.className = 'status-badge status-spam';
        } else {
            statusBadge.textContent = 'Looks Safe';
            statusBadge.className = 'status-badge status-safe';
        }

        // Score
        scoreText.textContent = `${data.score}%`;
        setTimeout(() => {
            scoreBar.style.width = `${data.score}%`;
            
            // Color based on score
            if (data.score < 40) {
                scoreBar.style.backgroundColor = 'var(--success)';
            } else if (data.score < 70) {
                scoreBar.style.backgroundColor = '#f59e0b'; // warning orange
            } else {
                scoreBar.style.backgroundColor = 'var(--danger)';
            }
        }, 100);

        // Reasons
        reasonsList.innerHTML = '';
        data.reasons.forEach(reason => {
            const li = document.createElement('li');
            li.textContent = reason;
            reasonsList.appendChild(li);
        });

        // Highlighted Text
        let htmlText = escapeHTML(originalText);
        
        // Case insensitive highlighting
        if (data.suspiciousWords && data.suspiciousWords.length > 0) {
            // Sort by length descending to avoid partial word replacements if nested
            const words = [...data.suspiciousWords].sort((a, b) => b.length - a.length);
            
            words.forEach(word => {
                const escapedWord = escapeRegExp(word);
                const regex = new RegExp(`\\b(${escapedWord})\\b`, 'gi');
                htmlText = htmlText.replace(regex, '<mark class="spam-word">$1</mark>');
            });
        }
        
        highlightedText.innerHTML = htmlText;
    }

    function escapeHTML(str) {
        return str
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    function escapeRegExp(string) {
        return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
});
