import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { siteContent } from './data';
import { transformMetadata } from '../metadata';
import { Education, Contact, Story } from '../widgets/Sections';

const originalInstitution = siteContent.education.institution;
const originalName = siteContent.profile.name;

afterEach(() => {
  siteContent.education.institution = originalInstitution;
  siteContent.profile.name = originalName;
});

describe('editable content', () => {
  it('renders a changed section value not present in original content.ts', () => {
    const editedInstitution = 'An edited institution name';
    expect(siteContent.education.institution).not.toBe(editedInstitution);
    siteContent.education.institution = editedInstitution;
    render(<Education />);
    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent(siteContent.education.degree);
    expect(screen.getByText(editedInstitution)).toBeInTheDocument();
  });

  it('renders every linked contact destination from content methods', () => {
    render(<Contact />);
    for (const method of siteContent.contact.methods) {
      expect(screen.getByText(method.value)).toBeInTheDocument();
      if ('href' in method) {
        expect(screen.getByText(method.value).closest('a')).toHaveAttribute('href', method.href);
      }
    }
  });

  it('keeps clean accessible names for the copy contact methods', () => {
    render(<Contact />);
    const email = screen.getByText('sarishvr@gmail.com').closest('button');
    expect(email).toHaveAccessibleName('Copy EMAIL: sarishvr@gmail.com');
  });

  it('renders contact methods with repeated labels without key collisions', () => {
    const originalMethods = siteContent.contact.methods;
    siteContent.contact.methods = [
      { icon: 'mail', label: 'EMAIL · CLICK TO COPY', value: 'first@example.com' },
      { icon: 'mail', label: 'EMAIL · CLICK TO COPY', value: 'second@example.com' },
    ];
    try {
      render(<Contact />);
      expect(screen.getByRole('button', { name: 'Copy EMAIL: first@example.com' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Copy EMAIL: second@example.com' })).toBeInTheDocument();
    } finally {
      siteContent.contact.methods = originalMethods;
    }
  });

  it('renders the original story location once', () => {
    render(<Story />);
    const { story } = siteContent;
    const expected = `${story.location.toUpperCase()} `;
    expect(document.querySelector('.location-line')).toHaveTextContent(expected.trim());
    expect(screen.queryByText(new RegExp(`${story.location}\\s+${story.location}`, 'i'))).not.toBeInTheDocument();
  });

  it('provides a bundled asset URL or inline data URL for every logo', () => {
    const logos = [...siteContent.experience.roles, ...siteContent.experience.earlierRoles].map(({ logo }) => logo);
    expect(logos.every((logo) => logo && (/^(\/|https?:|file:|data:image\/)/.test(logo)))).toBe(true);
  });

  it('HTML-escapes metadata and fails on unknown placeholders', () => {
    siteContent.profile.name = '<script>alert("name")</script>';
    const html = transformMetadata('<meta content="%SITE_NAME%" />', siteContent);
    expect(html).toContain('&lt;script&gt;alert(&quot;name&quot;)&lt;/script&gt;');
    expect(html).not.toContain('<script>');
    expect(() => transformMetadata('%SITE_UNKNOWN%', siteContent)).toThrow('Unresolved site content metadata');
  });

  it('derives the social image from the configured site URL', () => {
    const html = transformMetadata('<meta content="%SITE_IMAGE%" />', siteContent);
    expect(html).toContain(`${siteContent.metadata.url.replace(/\/$/, '')}/og-image.png`);
  });

  it('generates Person structured data from the editable content', () => {
    const html = transformMetadata('<!-- %SITE_JSON_LD% -->', siteContent);
    const payload = html
      .replace(/^<script type="application\/ld\+json">/, '')
      .replace(/<\/script>$/, '');
    const schema = JSON.parse(payload);
    expect(schema['@type']).toBe('Person');
    expect(schema.name).toBe(siteContent.profile.name);
    expect(schema.jobTitle).toBe(siteContent.profile.role);
    expect(schema.url).toBe(siteContent.metadata.url);
    expect(schema.sameAs).toContain(siteContent.links.github.url);
  });

  it('cannot break out of the JSON-LD script element', () => {
    siteContent.profile.name = '</script><img src=x onerror=alert(1)>';
    const html = transformMetadata('<!-- %SITE_JSON_LD% -->', siteContent);
    // Exactly one closing tag: the payload added none of its own.
    expect(html.match(/<\/script>/g)).toHaveLength(1);
    // Every angle bracket inside the payload is escaped, so no tag can form.
    const payload = html.replace(/^<script[^>]*>/, '').replace(/<\/script>$/, '');
    expect(payload).not.toMatch(/[<>]/);
    expect(payload).toContain('\\u003c/script\\u003e');
  });
});
