<% if (type === 'standalone' || type === 'remote') { -%>
require 'json'

package = JSON.parse(File.read(File.join(__dir__, '..', 'package.json')))
repository = package['repository']
repository = repository['url'] if repository.is_a?(Hash)

<% } -%>
Pod::Spec.new do |s|
  s.name           = '<%- project.name %>'
<% if (type === 'standalone' || type === 'remote') { -%>
  s.version        = package['version']
  s.summary        = package['description'] || package['name']
  s.description    = s.summary
  s.license        = package['license'] || 'UNLICENSED'
  s.author         = package['author'] || ''
  s.homepage       = package['homepage'] || 'https://docs.expo.dev/modules/'
<% } else { -%>
  s.version        = '1.0.0'
  s.summary        = 'A sample project summary'
  s.description    = 'A sample project description'
  s.author         = ''
  s.homepage       = 'https://docs.expo.dev/modules/'
<% } -%>
  s.platforms      = {
    :ios => '16.4',
    :tvos => '16.4'
  }
<% if (type === 'standalone' || type === 'remote') { -%>
  s.swift_version  = '5.9'
<% } -%>
  s.source         = { git: <% if (type === 'standalone' || type === 'remote') { %>repository || ''<% } else { %>''<% } %> }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
<% if (usesSwiftUI) { -%>
  s.dependency 'ExpoUI'
<% } -%>

  # Swift/Objective-C compatibility
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
