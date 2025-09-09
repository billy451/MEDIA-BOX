// Update the navbar creation function in include.js
function loadNavbarAndFooter() {
    // Get current page path to determine correct relative paths
    const currentPath = window.location.pathname;
    let basePath = '';
    
    // Determine base path based on current location
    if (currentPath.includes('Pages/Image-cards') || 
        currentPath.includes('Pages/Video-cards') || 
        currentPath.includes('Pages/Document-cards')) {
        basePath = '../../';
    } else if (currentPath.includes('Pages')) {
        basePath = '../';
    }
    
    // Navbar HTML with corrected paths
    const navbarHTML = `
        <header class="header">
            <div class="container nav-container">
                <a href="${basePath}index.html" class="nav-logo">
                    <i class="fas fa-cube"></i> Media-Box
                </a>

                <div class="hamburger" id="hamburger">
                    <span></span>
                    <span></span>
                    <span></span>
                </div>

                <ul class="nav-menu" id="navMenu">
                    <li class="nav-item"><a href="${basePath}index.html" class="nav-link">Home</a></li>
                    <li class="nav-item"><a href="${basePath}Pages/Image-cards/Image.html" class="nav-link">Images</a></li>
                    <li class="nav-item"><a href="${basePath}Pages/Video-cards/video.html" class="nav-link">Videos</a></li>
                    <li class="nav-item"><a href="${basePath}Pages/Document-cards/document.html" class="nav-link">Documents</a></li>
                    <li class="nav-item"><a href="${basePath}Pages/about.html" class="nav-link">About Us</a></li>
                    
                    <li class="nav-item dropdown">
                        <a href="#" class="nav-link">More Tools <i class="fas fa-chevron-down"></i></a>
                        <div class="dropdown-menu">
                            <a href="${basePath}Pages/Image-cards/Img-compress.html" class="dropdown-item">Compress Image</a>
                            <a href="${basePath}Pages/Image-cards/Img-converter.html" class="dropdown-item">Convert Image</a>
                            <a href="${basePath}Pages/Image-cards/Img-watermark.html" class="dropdown-item">Watermark Image</a>
                            <a href="${basePath}Pages/Video-cards/video-compress.html" class="dropdown-item">Compress Video</a>
                            <a href="${basePath}Pages/Video-cards/video-conversion.html" class="dropdown-item">Convert Video</a>
                        </div>
                    </li>
                </ul>

                <div class="nav-actions">
                    <a href="signin.html" class="nav-action-btn nav-login">Login</a>
                    <a href="signup.html" class="nav-action-btn nav-signup">Sign Up</a>
                </div>
            </div>
        </header>
    `;
    
    // Footer HTML with corrected paths
    const footerHTML = `
        <footer class="footer">
            <div class="container">
                <div class="footer-content">
                    <div class="footer-column">
                        <h3>Media-Box</h3>
                        <p>Professional media conversion tools for all your needs. Convert videos, documents, and images with ease.</p>
                        <div class="social-icons">
                            <a href="#"><i class="fab fa-facebook-f"></i></a>
                            <a href="#"><i class="fab fa-twitter"></i></a>
                            <a href="#"><i class="fab fa-instagram"></i></a>
                            <a href="#"><i class="fab fa-linkedin-in"></i></a>
                        </div>
                    </div>

                    <div class="footer-column">
                        <h3>Services</h3>
                        <ul>
                            <li><a href="${basePath}Pages/Video-cards/video.html">Video Conversion</a></li>
                            <li><a href="${basePath}Pages/Document-cards/document.html">Document Conversion</a></li>
                            <li><a href="${basePath}Pages/Image-cards/Image.html">Image Conversion</a></li>
                            <li><a href="${basePath}Pages/Video-cards/video-compress.html">Video Editing</a></li>
                            <li><a href="${basePath}Pages/Image-cards/Img-compress.html">Image Editing</a></li>
                        </ul>
                    </div>

                    <div class="footer-column">
                        <h3>Quick Links</h3>
                        <ul>
                            <li><a href="${basePath}index.html">Home</a></li>
                            <li><a href="${basePath}Pages/about.html">About Us</a></li>
                            <li><a href="#">Pricing</a></li>
                            <li><a href="#">Blog</a></li>
                            <li><a href="#">Contact</a></li>
                        </ul>
                    </div>

                    <div class="footer-column">
                        <h3>Contact Us</h3>
                        <ul>
                            <li><i class="fas fa-map-marker-alt"></i> 123 Conversion St, Digital City</li>
                            <li><i class="fas fa-phone"></i> +1 (555) 123-4567</li>
                            <li><i class="fas fa-envelope"></i> support@media-box.com</li>
                        </ul>
                    </div>
                </div>

                <div class="copyright">
                    <p>&copy; 2023 Media-Box. All rights reserved.</p>
                </div>
            </div>
        </footer>
    `;

    // Insert navbar and footer
    const navbarPlaceholder = document.getElementById('navbar');
    const footerPlaceholder = document.getElementById('footer');
    
    if (navbarPlaceholder) navbarPlaceholder.innerHTML = navbarHTML;
    if (footerPlaceholder) footerPlaceholder.innerHTML = footerHTML;
}

// Call the function when page loads
document.addEventListener('DOMContentLoaded', loadNavbarAndFooter);